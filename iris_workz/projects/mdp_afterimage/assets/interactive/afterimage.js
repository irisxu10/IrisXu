/* Afterimage — the artwork: light source, shutter, multiple exposure, saving.
 *
 *   Afterimage.mount(root, { mode: "full" | "embed", aboutHref, fullHref })
 *
 * The pointer (mouse over the field, or a finger / pen pressed on it) is the
 * light. Its path is fed to the engine as timed segments, so exposure depends
 * on how long the light stayed, not on how much it moved. Requires engine.js.
 */
(function () {
  "use strict";

  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COARSE = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ---------------------------------------------------------------- light
  // Tracks the light source and turns its path into exposure segments.
  function Light() {
    this.present = false; this.x = 0; this.y = 0; this.tAcc = 0;
    this.queue = []; this.speed = 0; this.dwell = 0;
  }
  Light.prototype.enter = function (x, y, t) { this.present = true; this.x = x; this.y = y; this.tAcc = t; this.queue.length = 0; };
  Light.prototype.leave = function () { this.present = false; this.queue.length = 0; };
  Light.prototype.move = function (x, y, t) { if (this.present) this.queue.push({ x: x, y: y, t: t }); };
  // returns segments in CSS px for the time up to `now` (ms)
  Light.prototype.collect = function (now, dt) {
    var segs = [], moved = 0, self = this;
    if (!this.present) { this.tAcc = now; this.dwell = Math.max(0, this.dwell - dt * 3); this.speed = 0; return segs; }
    this.queue.forEach(function (q) {
      if (q.t <= self.tAcc) { self.x = q.x; self.y = q.y; return; }
      var d = Math.min(0.1, (q.t - self.tAcc) / 1000);
      segs.push({ x0: self.x, y0: self.y, x1: q.x, y1: q.y, dt: d, t0: self.tAcc / 1000 });
      moved += Math.hypot(q.x - self.x, q.y - self.y);
      self.x = q.x; self.y = q.y; self.tAcc = q.t;
    });
    this.queue.length = 0;
    // no new position for a moment: the light is resting where it is
    if (now - this.tAcc > 45) {
      segs.push({ x0: this.x, y0: this.y, x1: this.x, y1: this.y, dt: Math.min(0.1, (now - this.tAcc) / 1000), t0: this.tAcc / 1000 });
      this.tAcc = now;
    }
    var v = moved / Math.max(dt, 1e-3);
    this.speed += (v - this.speed) * (1 - Math.exp(-dt / 0.15));
    if (this.speed < 28) this.dwell += dt; else this.dwell = Math.max(0, this.dwell - dt * 10);
    return segs;
  };

  // ---------------------------------------------------------------- mount
  function mount(root, opts) {
    opts = opts || {};
    var mode = opts.mode || "full";
    root.classList.add("afx");
    root.setAttribute("data-mode", mode);
    root.setAttribute("data-state", "arrive");

    var canvas = el("canvas", "afx-canvas");
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-roledescription", "exposure field");
    var lamp = el("div", "afx-lamp"); lamp.setAttribute("aria-hidden", "true");
    var status = el("p", "afx-status", '<span class="afx-dot" aria-hidden="true"></span><span class="afx-status-t"></span>');
    var statusT = status.querySelector(".afx-status-t");
    var top = el("div", "afx-top");
    var hint = el("p", "afx-hint"); hint.setAttribute("aria-hidden", "true");
    var arrive = el("div", "afx-arrive",
      (mode === "full" ? '<p class="afx-title">Afterimage</p>' : "") +
      '<p class="afx-sub">A record of staying.</p>' +
      '<button type="button" class="afx-btn afx-btn--solid" data-act="open">Open shutter</button>');
    var bar = el("div", "afx-bar",
      '<button type="button" class="afx-btn afx-btn--solid" data-act="close">Close shutter</button>' +
      '<button type="button" class="afx-btn afx-btn--solid" data-act="save">Save exposure</button>' +
      '<button type="button" class="afx-btn" data-act="again">Expose again</button>' +
      '<button type="button" class="afx-btn" data-act="new">New exposure</button>');
    var live = el("p", "afx-live"); live.setAttribute("aria-live", "polite");
    // an exposure made earlier in the work, shown dimly before the shutter opens (embedded page only)
    var poster = null;
    if (opts.posterSrc) { poster = el("img", "afx-poster"); poster.src = opts.posterSrc; poster.alt = ""; poster.setAttribute("aria-hidden", "true"); poster.decoding = "async"; }
    var keys = el("p", "afx-keys",
      "Keyboard: Enter opens and closes the shutter. Arrow keys move the light; hold Space to keep it in place. " +
      "S saves the exposure, R starts a new one.");
    keys.id = "afx-keys-" + Math.random().toString(36).slice(2, 7);
    canvas.setAttribute("aria-describedby", keys.id);

    if (opts.aboutHref) top.appendChild(el("a", "afx-btn afx-btn--quiet", '<span class="afx-wide">About this work</span><span class="afx-narrow">About</span>')).setAttribute("href", opts.aboutHref);
    var fsBtn = null;
    if (mode === "embed" && opts.fullHref) {
      var a = top.appendChild(el("a", "afx-btn afx-btn--quiet", "Full screen"));
      a.href = opts.fullHref;
    }
    [canvas, poster, lamp, status, top, hint, arrive, bar, live, keys].forEach(function (n) { if (n) root.appendChild(n); });

    var engine;
    try { engine = new window.AF_ENGINE.Engine(canvas); }
    catch (err) {
      root.setAttribute("data-state", "fallback");
      var fb = el("div", "afx-fallback",
        "<p>This browser can’t run the exposure field (it needs WebGL2).</p>" +
        (opts.fallbackImg ? '<img src="' + opts.fallbackImg + '" alt="An exposure made in the field: thin light trails and a soft, bright area where the light stayed.">' : ""));
      root.appendChild(fb);
      return { failed: true, reason: String(err && err.message || err) };
    }

    // ------------------------------------------------------------ state
    var state = "arrive", light = new Light(), kb = { x: 0, y: 0, until: 0, hold: false, on: false };
    var W = 0, H = 0, scale = 1, openTime = 0, totalTime = 0, exposures = 1, seed = 1, frame = 0;
    var running = true, visible = true, last = 0, hintStage = 0, hintT = 0, moveDist = 0, stay = null, stayAt = 0, returned = false;
    var api = { frames: 0 };

    function geometry() {
      var r = root.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      var dpr = Math.min(window.devicePixelRatio || 1, COARSE || W * H < 520000 ? 1.5 : 2);
      scale = Math.min(1, Math.sqrt(2400000 / (W * H)));
      engine.resize(Math.round(W * scale), Math.round(H * scale), Math.round(W * dpr), Math.round(H * dpr));
      if (!kb.x) { kb.x = W / 2; kb.y = H / 2; }
    }
    geometry();
    if (window.ResizeObserver) new ResizeObserver(function () { geometry(); if (!running || state !== "open") draw(); }).observe(root);

    function presRadius() { return clamp(Math.min(W, H) * 0.075, 26, 72); }

    // segments in CSS px -> engine
    function expose(segs, dwell) {
      var grow = 1 + 0.45 * smooth(0.4, 8, dwell);
      var recip = 1 / (1 + Math.max(0, dwell - 10) / 14);  // very long stillness: the film responds less
      var still = smooth(0.15, 1.0, dwell);                    // a resting light: presence takes over from the hand-held light
      segs.forEach(function (s) {
        engine.deposit({
          x0: s.x0 * scale, y0: s.y0 * scale, x1: s.x1 * scale, y1: s.y1 * scale, dt: s.dt, t0: s.t0,
          rPen: 2.2 * (1 + 1.0 * smooth(0.3, 5, dwell)) * scale, rPres: presRadius() * grow * scale, iPen: 100 * (1 - 0.92 * still), iPres: 0.75 * recip, still: still
        });
      });
    }

    function step(dt, now) {
      if (state !== "open") return;
      engine.beginDeposit();
      // keyboard light
      if (kb.on && !(kb.hold || now < kb.until)) { kb.on = false; light.leave(); }
      var segs = light.collect(now, dt);
      expose(segs, light.dwell);
      if (api.extra) api.extra(engine, dt);
      engine.update(dt);
      openTime += dt;
      segs.forEach(function (s) { moveDist += Math.hypot(s.x1 - s.x0, s.y1 - s.y0); });
      hints(dt);
    }

    function draw() {
      engine.render(seed, 1);
    }

    function loop(t) {
      if (!running) return;
      requestAnimationFrame(loop);
      if (!visible || lost) { last = t; return; }
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      step(dt, t);
      // film grain moves only while the shutter is open (and not with reduced motion)
      if (state === "open" && !REDUCED && (frame++ % 2 === 0)) seed = (seed * 1.618 + 0.37) % 97;
      draw();
      api.frames++;
      if (state === "open") {
        statusT.textContent = (exposures > 1 ? "Open · exposure " + exposures + " · " : "Open · ") + fmt(openTime);
        if (lampOn) { lamp.style.transform = "translate(" + light.x + "px," + light.y + "px)"; }
      }
    }

    // ------------------------------------------------------------ hints
    // Move. -> (if stillness not found) Stay. -> (after staying, once away) Return.
    function showHint(text) {
      if (hint.textContent === text && hint.classList.contains("is-on")) return;
      hint.textContent = text; hint.classList.add("is-on");
    }
    function hideHint() { hint.classList.remove("is-on"); }
    function hints(dt) {
      hintT += dt;
      var still = light.present && light.dwell > 1.6;
      if (still && !stay) { stay = { x: light.x, y: light.y }; stayAt = hintT; }
      if (hintStage === 0) { if (hintT > 0.9) { showHint("Move."); hintStage = 1; hintT = 0; } }
      else if (hintStage === 1) {
        if (moveDist > 500 || hintT > 5) { hideHint(); hintStage = 2; hintT = 0; }
      } else if (hintStage === 2) {
        if (stay) { hintStage = 4; hintT = 0; }
        else if (hintT > 3.5) { showHint("Stay."); hintStage = 3; hintT = 0; }
      } else if (hintStage === 3) {
        if (stay) { hideHint(); hintStage = 4; hintT = 0; }
        else if (hintT > 9) { hideHint(); hintStage = 4; hintT = 0; }
      } else if (hintStage === 4) {
        if (stay && light.present && Math.hypot(light.x - stay.x, light.y - stay.y) > presRadius() * 4 && hintT > 2.5) { showHint("Return."); hintStage = 5; hintT = 0; }
        else if (!stay && hintT > 8) { hintStage = 7; }
      } else if (hintStage === 5) {
        var back = light.present && Math.hypot(light.x - stay.x, light.y - stay.y) < presRadius() * 1.5;
        if (back || hintT > 7) { hideHint(); hintStage = 7; }
      }
    }

    // ------------------------------------------------------------ shutter
    var lampOn = false;
    function setState(s) {
      state = s;
      root.setAttribute("data-state", s);
      if (s !== "open") { light.leave(); kb.on = false; setLamp(false); hideHint(); }
      updateLabel();
    }
    function updateLabel() {
      var txt = state === "arrive" ? "Exposure field. The shutter is closed; nothing has been exposed yet." :
        state === "open" ? "Exposure field, shutter open. The light leaves a trace where it moves and builds up where it stays." :
          "Exposure field, shutter closed. " + (exposures > 1 ? exposures + " exposures, " : "") + fmt(totalTime + openTime) + " of exposure on this frame.";
      canvas.setAttribute("aria-label", txt);
    }
    function announce(t) { live.textContent = ""; setTimeout(function () { live.textContent = t; }, 30); }

    function open() {
      if (state === "open") return;
      if (state === "arrive") { engine.clear(); exposures = 1; totalTime = 0; }
      openTime = 0; hintStage = state === "arrive" ? 0 : 7; hintT = 0; moveDist = 0;
      setState("open");
      announce(exposures > 1 ? "Shutter open, exposure " + exposures + "." : "Shutter open.");
    }
    function close() {
      if (state !== "open") return;
      setState("closed");
      statusT.textContent = "Closed · " + (exposures > 1 ? exposures + " exposures · " : "") + fmt(totalTime + openTime);
      announce("Shutter closed. The exposure is fixed.");
      draw();
    }
    function again() {
      if (state !== "closed") return;
      totalTime += openTime;
      engine.bake(0.66);
      exposures++;
      open();
    }
    function fresh() {
      engine.clear(); exposures = 1; totalTime = 0; openTime = 0;
      state = "closed"; hintStage = 7;
      setState("closed");
      open();
      announce("New exposure. Shutter open.");
    }
    function save() {
      if (state === "arrive") return;
      draw();
      var d = new Date(), pad = function (n) { return ("0" + n).slice(-2); };
      var name = "afterimage-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + ".png";
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        api.lastSave = { name: name, size: blob.size };
        announce("Exposure saved as " + name + ".");
      }, "image/png");
    }

    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b || !root.contains(b)) return;
      var act = b.getAttribute("data-act");
      if (act === "open") { open(); canvas.focus({ preventScroll: true }); }
      else if (act === "close") close();
      else if (act === "save") save();
      else if (act === "again") { again(); canvas.focus({ preventScroll: true }); }
      else if (act === "new") { fresh(); canvas.focus({ preventScroll: true }); }
    });

    // ------------------------------------------------------------ pointer
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function setLamp(on) { lampOn = on; lamp.classList.toggle("is-on", on); }
    canvas.addEventListener("pointerenter", function (e) {
      if (state !== "open" || e.pointerType !== "mouse") return;
      var p = pos(e); light.enter(p.x, p.y, e.timeStamp); setLamp(true);
    });
    canvas.addEventListener("pointerdown", function (e) {
      if (state !== "open") return;
      var p = pos(e);
      if (e.pointerType !== "mouse") { light.enter(p.x, p.y, e.timeStamp); try { canvas.setPointerCapture(e.pointerId); } catch (err) { } }
      else if (!light.present) { light.enter(p.x, p.y, e.timeStamp); setLamp(true); }
    });
    canvas.addEventListener("pointermove", function (e) {
      if (state !== "open") return;
      if (!light.present && e.pointerType === "mouse") { var p0 = pos(e); light.enter(p0.x, p0.y, e.timeStamp); setLamp(true); return; }
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (!list.length) list = [e];
      list.forEach(function (ev) { var p = pos(ev); light.move(p.x, p.y, ev.timeStamp); });
      kb.on = false;
    });
    function up(e) { if (e.pointerType !== "mouse") light.leave(); }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", function () { light.leave(); });
    canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { light.leave(); setLamp(false); } });

    // embedded in a page: scrolling moves the field under a resting mouse; the light
    // goes out until the pointer moves again, instead of burning in at a stale spot
    if (mode === "embed") window.addEventListener("scroll", function () {
      if (state === "open" && light.present && !kb.on) { light.leave(); setLamp(false); }
    }, { passive: true });

    // ------------------------------------------------------------ keyboard
    canvas.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "Enter") { e.preventDefault(); if (state === "open") close(); else if (state === "closed") again(); else open(); return; }
      if (k === "s" || k === "S") { e.preventDefault(); save(); return; }
      if (k === "r" || k === "R") { e.preventDefault(); fresh(); return; }
      if (state !== "open") return;
      var step = e.shiftKey ? 24 : 6, dx = 0, dy = 0;
      if (k === "ArrowLeft") dx = -step; else if (k === "ArrowRight") dx = step;
      else if (k === "ArrowUp") dy = -step; else if (k === "ArrowDown") dy = step;
      else if (k === " ") { e.preventDefault(); if (!kb.hold) { kb.hold = true; kbOn(e.timeStamp); } return; }
      else return;
      e.preventDefault();
      kbOn(e.timeStamp);
      kb.x = clamp(kb.x + dx, 0, W); kb.y = clamp(kb.y + dy, 0, H);
      light.move(kb.x, kb.y, e.timeStamp);
      kb.until = performance.now() + 260;
    });
    canvas.addEventListener("keyup", function (e) { if (e.key === " ") kb.hold = false; });
    canvas.addEventListener("blur", function () { kb.hold = false; });
    function kbOn(t) {
      if (!kb.on) { kb.on = true; light.enter(kb.x, kb.y, t); setLamp(true); }
      kb.until = performance.now() + 260;
    }

    // The GPU can drop the context (sleep, memory pressure). Pause, then rebuild on the
    // same canvas when it returns; the exposure itself cannot be recovered.
    var lost = false;
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; });
    canvas.addEventListener("webglcontextrestored", function () {
      try { engine = new window.AF_ENGINE.Engine(canvas); api.engine = engine; engine.w = 0; geometry(); lost = false; draw(); }
      catch (err) { root.setAttribute("data-state", "fallback"); }
    });

    // ------------------------------------------------------------ lifecycle
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting && !document.hidden; }).observe(root);
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; last = 0; });
    updateLabel();
    requestAnimationFrame(loop);

    // ------------------------------------------------------------ api (tests, captures)
    api.state = function () { return { state: state, exposures: exposures, open: +openTime.toFixed(2), total: +(totalTime + openTime).toFixed(2), dwell: +light.dwell.toFixed(2), present: light.present, hint: hint.classList.contains("is-on") ? hint.textContent : "", W: W, H: H, scale: +scale.toFixed(3), sim: [engine.w, engine.h], canvas: [canvas.width, canvas.height] }; };
    api.open = open; api.close = close; api.again = again; api.fresh = fresh; api.save = save;
    api.sample = function (x, y) { return engine.sample(x * scale, y * scale, 2).map(function (v) { return +v.toFixed(4); }); };
    // Drive the light along a path in simulated time: pts = [[x, y] | null, ...] at 60 Hz (null = light off).
    api.simulate = function (pts, hz) {
      hz = hz || 60;
      var dt = 1 / hz, t = 0, l = new Light();
      if (state !== "open") setState("open");
      pts.forEach(function (p) {
        t += dt * 1000;
        if (p && !l.present) l.enter(p[0], p[1], t - dt * 1000);
        else if (!p && l.present) l.leave();
        if (p) l.move(p[0], p[1], t - 1);
        engine.beginDeposit();
        var segs = l.collect(t, dt);
        expose(segs, l.dwell);
        engine.update(dt);
        openTime += dt;
      });
      return { t: +(t / 1000).toFixed(2), dwell: +l.dwell.toFixed(2) };
    };
    api.render = function () { draw(); return canvas.toDataURL("image/png"); };
    api.setSeed = function (s) { seed = s; };
    api.stop = function () { running = false; };
    api.engine = engine; api.canvas = canvas; api.root = root;
    return api;
  }

  window.Afterimage = { mount: mount };
})();
