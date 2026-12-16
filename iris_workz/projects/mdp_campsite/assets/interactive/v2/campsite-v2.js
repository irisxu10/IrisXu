/* Night Campsite (2026) — the reimagined experience.
 *
 * A short arrival (a lamp-lit room, the lamp off, the door) and then a
 * clearing at night with a fire at its centre. Keepsakes come out of a cloth
 * backpack and can be set anywhere on the ground; the fire's field decides
 * how much of each one the light reveals.
 *
 * Built on the original Night Campsite (Iris Xu, December 2025, p5.js):
 * the inside-to-outside walk, the seventeen keepsakes and the fire's
 * strength rule come from it. Everything else here is new in 2026.
 * Depends on core.js, keepsakes.js and (optionally) sound.js.
 */
(function () {
  "use strict";

  var C = window.NC_CORE, K = window.NC_KEEPSAKES, S = window.NC_SOUND;
  var STORE = "nightCampsite.2026";
  var START = [[-0.46, 0.34], [0.44, 0.3], [-0.12, 0.62], [0.66, -0.12], [-0.7, -0.08], [0.2, -0.42]];

  function describe(light) {
    if (light > 0.72) return "in full firelight";
    if (light > 0.38) return "in the firelight";
    if (light > 0.1) return "at the edge of the light";
    return "in moonlight";
  }
  function easeInOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function load() { try { return JSON.parse(sessionStorage.getItem(STORE) || "null"); } catch (e) { return null; } }

  function mount(root, opts) {
    opts = opts || {};
    var mode = opts.mode || "embed";
    root.classList.add("ncx");
    root.setAttribute("data-mode", mode);
    root.innerHTML =
      '<canvas class="ncx-canvas"></canvas>' +
      '<div class="ncx-hits"></div>' +
      '<div class="ncx-top">' +
        '<button type="button" class="ncx-btn ncx-pack" aria-expanded="false" hidden><span class="ncx-pack-ico" aria-hidden="true"></span><span class="ncx-pack-label">Backpack</span><span class="ncx-pack-n"></span></button>' +
        '<div class="ncx-tools">' +
          (S && S.supported ? '<button type="button" class="ncx-btn ncx-sound" aria-pressed="false">Sound off</button>' : "") +
          '<button type="button" class="ncx-btn ncx-reset" hidden>Reset</button>' +
          '<button type="button" class="ncx-btn ncx-full" hidden>Full screen</button>' +
          (opts.aboutHref ? '<a class="ncx-btn ncx-about" href="' + opts.aboutHref + '">About<span class="ncx-wide"> this project</span></a>' : "") +
        "</div>" +
      "</div>" +
      '<p class="ncx-hint" aria-hidden="true"></p>' +
      '<div class="ncx-arrival">' +
        '<button type="button" class="ncx-spot ncx-lamp" aria-label="Turn off the lamp"></button>' +
        '<button type="button" class="ncx-spot ncx-door" aria-label="Open the door" hidden></button>' +
        '<p class="ncx-prompt"></p>' +
        '<button type="button" class="ncx-btn ncx-skip">Skip to the campsite</button>' +
      "</div>" +
      '<p class="ncx-live" aria-live="polite"></p>';

    var $ = function (s) { return root.querySelector(s); };
    var cv = $(".ncx-canvas"), ctx = cv.getContext("2d"), hitsEl = $(".ncx-hits");
    var packBtn = $(".ncx-pack"), packN = $(".ncx-pack-n"), packLabel = $(".ncx-pack-label");
    var soundBtn = $(".ncx-sound"), resetBtn = $(".ncx-reset"), fullBtn = $(".ncx-full");
    var hintEl = $(".ncx-hint"), arrivalEl = $(".ncx-arrival"), lampBtn = $(".ncx-lamp"), doorBtn = $(".ncx-door");
    var promptEl = $(".ncx-prompt"), skipBtn = $(".ncx-skip"), liveEl = $(".ncx-live");
    cv.setAttribute("role", "img");

    var reduceMQ = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var coarse = window.matchMedia ? matchMedia("(pointer: coarse)").matches : false;
    var reduce = reduceMQ.matches;

    var W = 0, H = 0, dpr = 1, g = null, low = false;
    var sky, night, lit, litBuf, vign, stars = [], clouds = [], weave = null;
    var parts = new C.Particles(64), puffs = [];
    var T = 0, fireClock = 0, last = 0, frames = 0, raf = 0, running = false, visible = true, onscreen = true;
    var strength = 0.3, flicker = 1, moonVis = 1, campT0 = null;
    var phase = "lamp", phaseT = 0, lamp = 1, seam = 0, doorA = 0, zoom = 0;
    var font = getComputedStyle(root).fontFamily || "system-ui, sans-serif";
    var view = null; // documentation only: "night" or "lit" draws one layer alone

    // ------------------------------------------------------------ objects
    var objs = {}, order = [];
    K.forEach(function (item, i) {
      var o = { item: item, idx: i, placed: false, u: 0, v: 0, warm: 0, lift: 0, liftV: 0, settle: 1, x: 0, y: 0, light: 0 };
      objs[item.id] = o; order.push(o);
      var b = document.createElement("button");
      b.type = "button"; b.className = "ncx-hit"; b.hidden = true; b.dataset.id = item.id;
      hitsEl.appendChild(b); o.btn = b;
      b.addEventListener("click", function (e) { e.preventDefault(); activate(o); });
      b.addEventListener("keydown", function (e) { keyOn(o, e); });
      b.addEventListener("focus", function () { focused = o; if (!o.placed && tray.open) { scrollToSlot(o); syncHits(true); } });
      b.addEventListener("blur", function () { if (focused === o) focused = null; });
    });
    var tray = { open: false, a: 0, top: 0, h: 0, slotW: 0, slotH: 0, x0: 0, size: 0, scroll: 0, maxScroll: 0 };
    var press = null;
    var hold = null, tapHeld = null, kb = null, hover = null, focused = null, labelO = null, labelUntil = 0;
    var hintStage = 0, hintUntil = 0, firstPlaceT = 0;

    function placedList() { return order.filter(function (o) { return o.placed; }); }
    function packCount() { return order.filter(function (o) { return !o.placed && !(hold && hold.o === o) && !(kb && kb.o === o) && tapHeld !== o; }).length; }

    // ---------------------------------------------------------- live text
    var liveTimer = 0;
    function say(text) { clearTimeout(liveTimer); liveEl.textContent = ""; liveTimer = setTimeout(function () { liveEl.textContent = text; }, 40); }
    function describeScene() {
      var p = placedList();
      var s = "A night campsite drawn in code: a fire burns at the centre of a clearing, under a moon";
      if (phase !== "camp") s = "A small room at night, lit by a lamp, with a door and a window onto the dark";
      else if (p.length) s += ". By the fire: " + p.map(function (o) { return o.item.en.toLowerCase() + " " + describe(o.light); }).join("; ");
      cv.setAttribute("aria-label", s + ".");
    }

    // ------------------------------------------------------------- layout
    function resize() {
      var r = root.getBoundingClientRect(), nw = Math.round(r.width), nh = Math.round(r.height);
      if (nw < 2 || nh < 2 || (nw === W && nh === H)) return;
      W = nw; H = nh;
      low = coarse || W * H < 520000;
      dpr = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      g = C.Geometry(W, H); g.density = low ? 0.7 : 1;
      root.toggleAttribute("data-portrait", g.portrait);
      sky = C.buildSky(g, dpr); night = C.buildLandscape(g, dpr, false); lit = C.buildLandscape(g, dpr, true);
      litBuf = C.canvas(cv.width, cv.height);
      stars = C.makeStars(g, Math.round(W * g.hy / (low ? 3600 : 2400)));
      parts.max = reduce ? 0 : low ? 34 : 64;
      buildClouds(); buildVignette(); layoutTray();
      g.moon = { x: W * (W > H ? 0.8 : 0.74), y: g.hy * (W > H ? 0.3 : 0.62), r: C.clamp(Math.min(W, H) * 0.032, 10, 30) };
      positionSpots(); syncHits(true); draw();
    }

    function buildVignette() {
      vign = C.canvas(W * dpr / 2, H * dpr / 2);
      var c = vign.getContext("2d"), w = vign.width, h = vign.height;
      var gr = c.createRadialGradient(w / 2, h * 0.56, Math.min(w, h) * 0.36, w / 2, h * 0.56, Math.max(w, h) * 0.78);
      gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(2,3,8,0.62)");
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }

    function buildClouds() {
      var r = C.rng(5); clouds = [];
      for (var i = 0; i < 3; i++) {
        var w = W * (0.28 + r() * 0.16), h = g.hy * (0.07 + r() * 0.05), cc = C.canvas(w * dpr, h * dpr * 2.2), c = cc.getContext("2d");
        c.scale(dpr, dpr);
        for (var b = 0; b < 7; b++) {
          var bx = w * (0.15 + r() * 0.7), by = h * (0.7 + r() * 0.5), br = h * (0.5 + r() * 0.6);
          var gr = c.createRadialGradient(bx, by, 0, bx, by, br * 1.6);
          gr.addColorStop(0, "rgba(64,66,104,0.5)"); gr.addColorStop(1, "rgba(64,66,104,0)");
          c.fillStyle = gr; c.fillRect(bx - br * 2, by - br * 2, br * 4, br * 4);
        }
        clouds.push({ cv: cc, w: w, h: h * 2.2, x: (i === 0 ? W * 0.32 : r() * W), y: g.hy * (0.12 + i * 0.12), v: 3 + r() * 4 });
      }
    }

    // One row of keepsakes on a cloth along the bottom edge. Where the row is
    // wider than the scene, it slides sideways under a finger or the wheel.
    function layoutTray() {
      var avail = W - 48;
      tray.slotW = C.clamp(avail / K.length, 62, 84);
      tray.slotH = Math.min(tray.slotW, H * 0.16);
      tray.size = Math.min(tray.slotW * 0.76, tray.slotH * 0.84);
      tray.h = tray.slotH + 30;
      var content = tray.slotW * K.length;
      tray.x0 = content <= avail ? (W - content) / 2 : 24;
      tray.maxScroll = Math.max(0, content - avail);
      tray.scroll = C.clamp(tray.scroll || 0, 0, tray.maxScroll);
    }
    function slotPos(o) {
      return { x: tray.x0 + o.idx * tray.slotW + tray.slotW / 2 - tray.scroll, y: tray.top + 16 + tray.slotH * 0.86 };
    }
    function scrollToSlot(o) {
      if (!tray.maxScroll) return;
      var x = tray.x0 + o.idx * tray.slotW + tray.slotW / 2;
      if (x - tray.scroll < 40 + tray.slotW / 2) tray.scroll = C.clamp(x - 40 - tray.slotW / 2, 0, tray.maxScroll);
      else if (x - tray.scroll > W - 40 - tray.slotW / 2) tray.scroll = C.clamp(x - W + 40 + tray.slotW / 2, 0, tray.maxScroll);
    }

    // interior geometry (the arrival)
    function room() {
      var por = W < H * 0.95, floor = H * 0.8;
      var d = { x: W * (por ? 0.07 : 0.13), y: H * (por ? 0.3 : 0.2), w: W * (por ? 0.3 : 0.15) };
      d.h = floor - d.y;
      var win = { x: W * (por ? 0.46 : 0.57), y: H * (por ? 0.14 : 0.17), w: W * (por ? 0.47 : 0.31), h: H * (por ? 0.24 : 0.36) };
      var lp = { x: por ? W * 0.7 : W * 0.46, table: por ? H * 0.62 : floor - H * 0.16 };
      lp.bulb = lp.table - H * (por ? 0.13 : 0.15);
      lp.w = Math.min(W * (por ? 0.16 : 0.07), 110);
      return { por: por, floor: floor, door: d, win: win, lamp: lp };
    }
    function positionSpots() {
      var R = room(), L = R.lamp, D = R.door;
      place(lampBtn, L.x - L.w * 0.8, L.bulb - L.w * 0.9, L.w * 1.6, L.table - L.bulb + L.w * 1.0);
      place(doorBtn, D.x, D.y, D.w, D.h);
    }
    function place(el, x, y, w, h) { el.style.left = x + "px"; el.style.top = y + "px"; el.style.width = w + "px"; el.style.height = h + "px"; }

    // ----------------------------------------------------------- the field
    function objPos(o) {
      if ((hold && hold.o === o) || tapHeld === o) return { x: o.x, y: o.y };
      if (!o.placed && !(kb && kb.o === o)) return slotPos(o);
      return g.fromNorm(o.u, o.v);
    }
    function sizeAt(y) { return g.base * g.depth(y); }
    function groundClamp(x, y, s) {
      var maxY = tray.open ? Math.min(H - 6, tray.top - 4) : H - 6;
      return { x: C.clamp(x, s * 0.45, W - s * 0.45), y: C.clamp(y, g.hy + g.gh * 0.06, maxY) };
    }
    function keepFromFire(n) {
      var d = Math.sqrt(n.u * n.u + n.v * n.v), m = 0.25;
      if (d >= m) return { n: n, moved: false };
      if (d < 1e-3) return { n: { u: 0, v: m }, moved: true };
      return { n: { u: n.u * m / d, v: n.v * m / d }, moved: true };
    }

    // ------------------------------------------------------------ actions
    function setDown(o, x, y, how) {
      var s = sizeAt(y), p = groundClamp(x, y, s), k = keepFromFire(g.toNorm(p.x, p.y));
      o.u = k.n.u; o.v = k.n.v; o.placed = true;
      if (!reduce) { o.lift = 1; o.liftV = 0; puff(g.fromNorm(o.u, o.v)); } else o.lift = 0;
      o.settle = 0;
      var q = g.fromNorm(o.u, o.v);
      o.light = g.light(q.x, q.y, strength);
      if (!firstPlaceT) { firstPlaceT = T; hintStage = 2; hintUntil = T + 7; }
      if (how !== "quiet") say(o.item.en + " set down " + describe(o.light) + (k.moved ? ", a little back from the flames" : "") + ".");
      save(); refresh();
    }
    function toPack(o, quiet) {
      o.placed = false; o.lift = 0; o.warm = 0;
      if (kb && kb.o === o) kb = null;
      if (!quiet) say(o.item.en + " back in the backpack.");
      save(); refresh();
    }
    function openTray(v, quiet) {
      tray.open = v;
      packBtn.setAttribute("aria-expanded", String(v));
      if (v && hintStage === 0) hintStage = 1;
      refresh();
      if (!quiet) say(v ? "The backpack is open: " + packCount() + " keepsakes on the cloth." : "Backpack closed.");
      if (v && !quiet) { var first = order.filter(function (o) { return !o.placed; })[0]; if (first) setTimeout(function () { first.btn.focus(); }, 30); }
    }
    function puff(p) {
      for (var i = 0; i < 6; i++) puffs.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y - 2, vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 10, life: 0, max: 0.6 + Math.random() * 0.5 });
    }

    // keyboard / assistive activation
    function activate(o) {
      if (phase !== "camp") return;
      if (kb && kb.o === o) {
        var p = g.fromNorm(o.u, o.v); kb = null; setDown(o, p.x, p.y); o.btn.focus(); return;
      }
      if (kb) { var q = g.fromNorm(kb.o.u, kb.o.v), prev = kb.o; kb = null; setDown(prev, q.x, q.y, "quiet"); }
      if (!o.placed) {
        var used = placedList().length, s = START[used % START.length];
        var k = keepFromFire({ u: s[0], v: s[1] });
        o.u = k.n.u; o.v = k.n.v; o.lift = 1; o.liftV = 0;
        kb = { o: o, from: null };
        say("Holding the " + o.item.en.toLowerCase() + ". Arrow keys move it, Enter sets it down, Escape puts it back.");
      } else {
        o.placed = false; o.lift = 1; o.liftV = 0;
        kb = { o: o, from: { u: o.u, v: o.v } };
        say("Holding the " + o.item.en.toLowerCase() + ", " + describe(o.light) + ". Arrow keys move it, Enter sets it down, Delete puts it back in the backpack.");
      }
      refresh();
    }
    function keyOn(o, e) {
      if (phase !== "camp") return;
      var k = e.key;
      if (kb && kb.o === o) {
        var step = e.shiftKey ? 0.15 : 0.05, du = 0, dv = 0;
        if (k === "ArrowLeft") du = -step; else if (k === "ArrowRight") du = step;
        else if (k === "ArrowUp") dv = -step; else if (k === "ArrowDown") dv = step;
        if (du || dv) {
          e.preventDefault();
          var p = g.fromNorm(o.u + du, o.v + dv), s = sizeAt(p.y), c = groundClamp(p.x, p.y, s), n = g.toNorm(c.x, c.y);
          o.u = n.u; o.v = n.v; syncHits(); return;
        }
        if (k === "Escape") {
          e.preventDefault();
          if (kb.from) { o.u = kb.from.u; o.v = kb.from.v; kb = null; o.placed = true; o.lift = 0; say(o.item.en + " left where it was."); }
          else { kb = null; toPack(o); }
          refresh(); return;
        }
        if (k === "Delete" || k === "Backspace") { e.preventDefault(); kb = null; toPack(o); if (tray.open) o.btn.focus(); else packBtn.focus(); return; }
        return;
      }
      if (o.placed && (k === "Delete" || k === "Backspace")) { e.preventDefault(); toPack(o); packBtn.focus(); }
      if (k === "Escape" && tray.open) { e.preventDefault(); openTray(false); packBtn.focus(); }
    }

    // pointer: drag, or tap then tap
    function local(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function hitScene(x, y) {
      var best = null;
      placedList().forEach(function (o) {
        var p = g.fromNorm(o.u, o.v), s = sizeAt(p.y), hw = Math.max(22, s * o.item.w * 0.55), top = p.y - Math.max(36, s * o.item.h * 1.05);
        if (x > p.x - hw && x < p.x + hw && y > top && y < p.y + 10 && (!best || p.y > best.y)) best = { o: o, y: p.y, x: p.x };
      });
      return best;
    }
    function hitTray(x, y) {
      if (!tray.open || y < tray.top) return null;
      for (var i = 0; i < order.length; i++) {
        var o = order[i]; if (o.placed || tapHeld === o) continue;
        var p = slotPos(o);
        if (Math.abs(x - p.x) < tray.slotW / 2 && y > p.y - tray.slotH * 0.95 && y < p.y + tray.slotH * 0.3) return { o: o, x: p.x, y: p.y };
      }
      return null;
    }
    function wants(x, y) { return phase === "camp" && (!!tapHeld || !!hitTray(x, y) || !!hitScene(x, y) || (tray.open && y > tray.top)); }

    cv.addEventListener("touchstart", function (e) {
      if (mode === "full") return;
      var t = e.touches[0], r = cv.getBoundingClientRect();
      if (t && wants(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
    }, { passive: false });

    cv.addEventListener("pointerdown", function (e) {
      if (phase !== "camp" || (e.button && e.button !== 0)) return;
      var p = local(e);
      if (kb) { var q = g.fromNorm(kb.o.u, kb.o.v), prev = kb.o; kb = null; setDown(prev, q.x, q.y, "quiet"); }
      if (tray.open && p.y > tray.top) {
        var ht = hitTray(p.x, p.y);
        press = { x: p.x, y: p.y, h: ht, scroll0: tray.scroll, mode: null, id: e.pointerId };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
        return;
      }
      var h = hitScene(p.x, p.y), src = "scene";
      if (h) {
        var o = h.o;
        if (tapHeld && tapHeld !== o) tapHeld = null;
        hold = { o: o, src: src, dx: h.x - p.x, dy: h.y - p.y, sx: p.x, sy: p.y, t0: T, moved: false, from: src === "scene" ? { u: o.u, v: o.v } : null };
        o.x = h.x; o.y = h.y;
        if (src === "scene") o.placed = false;
        o.lift = 1; o.liftV = 0;
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        cv.style.cursor = "grabbing";
        e.preventDefault();
        return;
      }
      if (tapHeld) {
        var o2 = tapHeld; tapHeld = null;
        if (tray.open && p.y > tray.top) { refresh(); return; }
        setDown(o2, p.x, p.y);
      }
    });
    function takeFromTray(h, p) {
      var o = h.o;
      if (tapHeld && tapHeld !== o) tapHeld = null;
      hold = { o: o, src: "tray", dx: h.x - p.x, dy: h.y - p.y, sx: p.x, sy: p.y, t0: T, moved: true, from: null };
      o.x = h.x; o.y = h.y; o.lift = 1; o.liftV = 0;
      cv.style.cursor = "grabbing";
    }
    cv.addEventListener("pointermove", function (e) {
      var p = local(e);
      if (press && !hold) {
        var dx = p.x - press.x, dy = p.y - press.y;
        if (!press.mode && Math.hypot(dx, dy) > 7) {
          if (tray.maxScroll && Math.abs(dx) > Math.abs(dy) * 1.2) press.mode = "scroll";
          else if (press.h) { press.mode = "take"; takeFromTray(press.h, { x: press.x, y: press.y }); }
          else press.mode = "none";
        }
        if (press.mode === "scroll") { tray.scroll = C.clamp(press.scroll0 - dx, 0, tray.maxScroll); syncHits(true); }
        if (!hold) return;
      }
      if (hold) {
        if (!hold.moved && Math.hypot(p.x - hold.sx, p.y - hold.sy) > 6) hold.moved = true;
        hold.o.x = p.x + hold.dx; hold.o.y = Math.max(g.hy + g.gh * 0.04, p.y + hold.dy);
        return;
      }
      if (phase !== "camp" || e.pointerType === "touch") return;
      var h = hitTray(p.x, p.y) || hitScene(p.x, p.y);
      hover = h ? h.o : null;
      cv.style.cursor = h ? "grab" : tapHeld && p.y > g.hy ? "copy" : "";
    });
    function endHold(e, cancel) {
      if (!hold) return;
      var o = hold.o, p = e ? local(e) : { x: o.x, y: o.y };
      var hd = hold; hold = null; cv.style.cursor = "";
      if (cancel) {
        if (hd.from) { o.u = hd.from.u; o.v = hd.from.v; o.placed = true; o.lift = 0; }
        refresh(); return;
      }
      if (!hd.moved) {
        if (hd.src === "tray") { tapHeld = o; o.x = slotPos(o).x; o.y = tray.top - 8; say("Holding the " + o.item.en.toLowerCase() + ". Tap the ground to set it down."); refresh(); return; }
        o.u = hd.from.u; o.v = hd.from.v; o.placed = true; o.lift = 0;
        labelO = o; labelUntil = T + 2.6; refresh(); return;
      }
      if (tray.open && p.y > tray.top + 6) { toPack(o); return; }
      setDown(o, o.x, o.y);
    }
    cv.addEventListener("pointerup", function (e) {
      if (press && !hold) {
        var pr = press; press = null;
        if (!pr.mode && pr.h) {
          var o = pr.h.o;
          if (tapHeld === o) { tapHeld = null; refresh(); return; }
          tapHeld = o; o.x = pr.h.x; o.y = tray.top - 10;
          say("Holding the " + o.item.en.toLowerCase() + ". Tap the ground to set it down.");
          refresh();
        }
        return;
      }
      press = null;
      endHold(e, false);
    });
    cv.addEventListener("pointercancel", function () { press = null; endHold(null, true); });
    cv.addEventListener("wheel", function (e) {
      if (!tray.open || !tray.maxScroll) return;
      var p = local(e); if (p.y < tray.top) return;
      e.preventDefault();
      tray.scroll = C.clamp(tray.scroll + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY), 0, tray.maxScroll);
      syncHits(true);
    }, { passive: false });
    cv.addEventListener("pointerleave", function () { hover = null; });

    // ------------------------------------------------------------ controls
    packBtn.addEventListener("click", function () { if (tapHeld) tapHeld = null; openTray(!tray.open); });
    if (soundBtn) soundBtn.addEventListener("click", function () {
      if (S.on) { S.disable(); soundBtn.setAttribute("aria-pressed", "false"); soundBtn.textContent = "Sound off"; }
      else if (S.enable()) { S.setOutside(phase === "camp" ? 1 : doorA); soundBtn.setAttribute("aria-pressed", "true"); soundBtn.textContent = "Sound on"; }
    });
    resetBtn.addEventListener("click", function () {
      hold = null; tapHeld = null; kb = null;
      order.forEach(function (o) { o.placed = false; o.warm = 0; o.lift = 0; });
      campT0 = T; firstPlaceT = 0; hintStage = tray.open ? 1 : 0; save(); refresh();
      say("The keepsakes are back in the backpack, and the fire is starting again.");
    });
    if (mode === "embed" && root.requestFullscreen && document.fullscreenEnabled) {
      fullBtn.hidden = false;
      fullBtn.addEventListener("click", function () { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(function () {}); });
      document.addEventListener("fullscreenchange", function () { fullBtn.textContent = document.fullscreenElement === root ? "Exit full screen" : "Full screen"; });
    }
    lampBtn.addEventListener("click", function () { if (phase === "lamp") go("dark"); });
    doorBtn.addEventListener("click", function () { if (phase === "dark" && seam > 0.2) go("door"); });
    skipBtn.addEventListener("click", function () { go("camp", true); });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && tray.open && !kb) { openTray(false); packBtn.focus(); }
    });

    function go(next, skipped) {
      phase = next; phaseT = T;
      if (next === "dark") { lampBtn.hidden = true; prompt(""); say("The lamp is off."); }
      if (next === "door") { doorBtn.hidden = true; prompt(""); campT0 = T; if (S) S.setOutside(1); }
      if (next === "camp") {
        if (campT0 === null || skipped) campT0 = T - (skipped ? 4 : 0);
        arrivalEl.hidden = true; packBtn.hidden = false; resetBtn.hidden = false;
        if (S) S.setOutside(1);
        save(); say("Outside. A fire burns at the centre of the clearing. The backpack is at the top left.");
        if (skipped || mode === "full") packBtn.focus({ preventScroll: true });
      }
      refresh();
    }
    function prompt(text) { promptEl.textContent = text; promptEl.classList.toggle("is-on", !!text); }

    function refresh() {
      var n = packCount();
      packN.textContent = n ? String(n) : "empty";
      packBtn.setAttribute("aria-label", (tray.open ? "Close the backpack" : "Open the backpack") + ", " + (n ? n + " keepsakes inside" : "empty"));
      syncHits(true); describeScene();
    }

    var hitCache = {};
    function syncHits(force) {
      if (!g) return;
      order.forEach(function (o) {
        var b = o.btn, show, p, s;
        if (phase !== "camp") show = false;
        else if (o.placed || (kb && kb.o === o)) { p = g.fromNorm(o.u, o.v); s = sizeAt(p.y); show = true; }
        else if (tray.open && tapHeld !== o) { p = slotPos(o); s = tray.size; show = true; }
        else show = false;
        if (b.hidden === show) b.hidden = !show;
        if (!show) return;
        var w = Math.max(40, s * o.item.w * 1.05), h = Math.max(40, s * o.item.h * 1.1);
        var lift = (o.lift > 0 ? o.lift * s * 0.22 : 0);
        var key = Math.round(p.x - w / 2) + "," + Math.round(p.y - h - lift) + "," + Math.round(w) + "," + Math.round(h);
        if (!force && hitCache[o.item.id] === key) return;
        hitCache[o.item.id] = key;
        b.style.transform = "translate(" + Math.round(p.x - w / 2) + "px," + Math.round(p.y - h + 6 - lift) + "px)";
        b.style.width = Math.round(w) + "px"; b.style.height = Math.round(h) + "px";
        var where = o.placed || (kb && kb.o === o) ? describe(o.light) : "on the cloth";
        var label = o.item.en + ", " + where + (kb && kb.o === o ? ". Held" : o.placed ? "" : ". Take it out");
        if (b.getAttribute("aria-label") !== label) b.setAttribute("aria-label", label);
      });
    }

    // -------------------------------------------------------------- storage
    function save() {
      try {
        sessionStorage.setItem(STORE, JSON.stringify({
          v: 1, arrived: phase === "camp" || phase === "door",
          placed: placedList().map(function (o) { return { id: o.item.id, u: +o.u.toFixed(3), v: +o.v.toFixed(3) }; })
        }));
      } catch (e) {}
    }

    // -------------------------------------------------------------- drawing
    function drawSkyAndLand(c, t) {
      c.drawImage(sky, 0, 0, W, sky.height / dpr);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], a = s.a * (s.tw && !reduce ? 0.55 + 0.45 * Math.sin(t * s.f + s.p) : 1);
        c.fillStyle = "rgba(236,234,255," + a.toFixed(3) + ")"; c.fillRect(s.x, s.y, s.s, s.s);
      }
      var m = g.moon, cover = 0;
      clouds.forEach(function (cl) {
        var dx = Math.abs(cl.x + cl.w / 2 - m.x), dy = Math.abs(cl.y + cl.h / 2 - m.y);
        if (dx < cl.w * 0.42 && dy < cl.h * 0.45) cover = Math.max(cover, 1 - dx / (cl.w * 0.42));
      });
      moonVis += ((1 - 0.6 * cover) - moonVis) * 0.05;
      var halo = c.createRadialGradient(m.x, m.y, m.r * 0.9, m.x, m.y, m.r * 7);
      halo.addColorStop(0, "rgba(206,214,255," + (0.22 * moonVis) + ")"); halo.addColorStop(1, "rgba(206,214,255,0)");
      c.fillStyle = halo; c.beginPath(); c.arc(m.x, m.y, m.r * 7, 0, 7); c.fill();
      c.fillStyle = "rgba(240,241,247," + (0.55 + 0.45 * moonVis) + ")"; c.beginPath(); c.arc(m.x, m.y, m.r, 0, 7); c.fill();
      c.fillStyle = "rgba(190,194,210," + (0.35 * moonVis) + ")";
      c.beginPath(); c.arc(m.x - m.r * 0.3, m.y - m.r * 0.15, m.r * 0.22, 0, 7); c.arc(m.x + m.r * 0.25, m.y + m.r * 0.3, m.r * 0.16, 0, 7); c.fill();
      clouds.forEach(function (cl) { c.drawImage(cl.cv, cl.x, cl.y, cl.w, cl.h); });
      c.drawImage(night, 0, 0, W, H);
      if (moonVis < 0.99) { c.fillStyle = "rgba(3,4,10," + (0.3 * (1 - moonVis)) + ")"; c.fillRect(0, 0, W, H); }
      if (view === "night") return;
      if (view === "lit") { c.drawImage(lit, 0, 0, W, H); return; }
      // the firelit landscape, shown through the fire's field
      var reach = g.reach(strength), rx = g.Rx * reach, ry = g.Ry * reach;
      var bx = Math.max(0, Math.floor((g.fx - rx) * dpr)), by = Math.max(0, Math.floor((g.fy - ry) * dpr));
      var bw = Math.min(cv.width - bx, Math.ceil(rx * 2 * dpr)), bh = Math.min(cv.height - by, Math.ceil(ry * 2 * dpr));
      var b = litBuf.getContext("2d");
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "source-over";
      b.clearRect(bx, by, bw, bh); b.drawImage(lit, bx, by, bw, bh, bx, by, bw, bh);
      b.globalCompositeOperation = "destination-in";
      b.setTransform(dpr * rx, 0, 0, dpr * ry, dpr * g.fx, dpr * g.fy);
      var mg = b.createRadialGradient(0, 0, 0, 0, 0, 1), sMax = Math.min(1, strength);
      for (var k = 0; k <= 10; k++) mg.addColorStop(k / 10, "rgba(0,0,0," + (g.falloff(k / 10) * sMax).toFixed(3) + ")");
      b.fillStyle = mg; b.fillRect(-1, -1, 2, 2);
      c.drawImage(litBuf, bx, by, bw, bh, bx / dpr, by / dpr, bw / dpr, bh / dpr);
      // warm air around the fire
      c.save(); c.globalCompositeOperation = "lighter"; c.translate(g.fx, g.fy); c.scale(rx * 1.25, ry * 1.25);
      var wg = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      wg.addColorStop(0, "rgba(255,122,52," + (0.2 * strength) + ")"); wg.addColorStop(1, "rgba(255,122,52,0)");
      c.fillStyle = wg; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    }

    function shadow(c, x, y, s, light, lift) {
      var ang = Math.atan2(y - g.fy, x - g.fx), dn = g.dn(x, y);
      c.save(); c.translate(x, y); c.scale(1, 0.36);
      var cg = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.42);
      cg.addColorStop(0, "rgba(0,0,0," + (0.45 * (1 - lift * 0.6)) + ")"); cg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = cg; c.beginPath(); c.arc(0, 0, s * 0.42, 0, 7); c.fill(); c.restore();
      if (light < 0.02) return;
      c.save(); c.translate(x, y); c.rotate(ang); c.scale(1, 0.3);
      var len = s * (0.55 + 1.5 * Math.min(1.1, dn)), sg = c.createRadialGradient(len * 0.45, 0, 0, len * 0.45, 0, len * 0.62);
      sg.addColorStop(0, "rgba(0,0,0," + (0.6 * light * (1 - lift * 0.7)) + ")"); sg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sg; c.beginPath(); c.arc(len * 0.45, 0, len * 0.62, 0, 7); c.fill(); c.restore();
    }

    function warmOf(o) { return view === "night" ? 0 : view === "lit" ? 1 : o.warm; }
    function keepsake(c, o, x, y, s, light) {
      var lift = Math.max(-0.1, o.lift), dy = lift * s * 0.22, sc = 1 + 0.07 * Math.max(0, lift);
      var ang = Math.atan2(g.fy - y, g.fx - x);
      if (sc !== 1 || lift < 0) {
        c.save(); c.translate(x, y - dy); c.scale(sc * (lift < 0 ? 1 - lift * 0.5 : 1), sc * (lift < 0 ? 1 + lift : 1)); c.translate(-x, -y);
        C.drawKeepsake(c, o.item, x, y, s, dpr, light, warmOf(o), ang, moonVis, flicker);
        c.restore();
      } else C.drawKeepsake(c, o.item, x, y - dy, s, dpr, light, warmOf(o), ang, moonVis, flicker);
    }

    function label(c, o, x, y, s) {
      var name = o.item.en, zh = o.item.zh;
      c.font = "500 12.5px " + font; c.textAlign = "center"; c.textBaseline = "top";
      var tw = c.measureText(name).width; c.font = "400 11.5px " + font; tw += c.measureText(zh).width + 12;
      var ly = Math.min(H - 26, y + 8);
      x = C.clamp(x, tw / 2 + 16, W - tw / 2 - 16);
      c.fillStyle = "rgba(10,13,26,0.66)"; c.beginPath(); c.roundRect(x - tw / 2 - 10, ly - 4, tw + 20, 22, 11); c.fill();
      c.font = "500 12.5px " + font; c.textAlign = "left"; var nw = c.measureText(name).width;
      c.fillStyle = "rgba(244,236,222,0.96)"; c.fillText(name, x - tw / 2, ly);
      c.font = "400 11.5px " + font; c.fillStyle = "rgba(244,236,222,0.6)"; c.fillText(zh, x - tw / 2 + nw + 12, ly + 1);
    }

    function drawTray(c) {
      if (tray.a <= 0.001) return;
      var top = tray.top, x0 = 12, x1 = W - 12;
      c.save();
      c.beginPath(); c.moveTo(x0, H + 4); c.lineTo(x0, top + 16);
      c.quadraticCurveTo(x0, top, x0 + 18, top + 2);
      var segs = 6;
      for (var i = 1; i <= segs; i++) { var xx = x0 + 18 + (x1 - x0 - 36) * (i / segs); c.quadraticCurveTo(xx - (x1 - x0) / segs / 2, top + (i % 2 ? -3 : 5), xx, top + 2); }
      c.quadraticCurveTo(x1, top, x1, top + 16); c.lineTo(x1, H + 4); c.closePath();
      var gr = c.createLinearGradient(0, top, 0, H);
      gr.addColorStop(0, "rgba(44,47,74,0.97)"); gr.addColorStop(1, "rgba(25,27,46,0.98)");
      c.fillStyle = gr; c.fill();
      c.save(); c.clip();
      if (!weave) {
        weave = C.canvas(6, 6); var wc = weave.getContext("2d");
        wc.fillStyle = "rgba(255,255,255,0.035)"; wc.fillRect(0, 0, 3, 1); wc.fillRect(3, 3, 3, 1); wc.fillStyle = "rgba(0,0,0,0.08)"; wc.fillRect(0, 2, 1, 3);
      }
      c.fillStyle = c.createPattern(weave, "repeat"); c.fillRect(x0, top - 6, x1 - x0, H - top + 10);
      var fg = c.createLinearGradient(0, top, 0, top + 40);
      fg.addColorStop(0, "rgba(255,170,100," + (0.1 * strength) + ")"); fg.addColorStop(1, "rgba(255,170,100,0)");
      c.fillStyle = fg; c.fillRect(x0, top - 6, x1 - x0, 46);
      c.restore();
      c.setLineDash([5, 5]); c.strokeStyle = "rgba(214,190,150,0.32)"; c.lineWidth = 1;
      c.beginPath(); c.roundRect(x0 + 8, top + 9, x1 - x0 - 16, H - top + 4, 12); c.stroke(); c.setLineDash([]);
      c.save(); c.beginPath(); c.rect(x0 + 6, top - tray.slotH, x1 - x0 - 12, H); c.clip();
      order.forEach(function (o) {
        var p = slotPos(o);
        if (p.x < -tray.slotW || p.x > W + tray.slotW) return;
        if (o.placed || (hold && hold.o === o) || tapHeld === o || (kb && kb.o === o)) {
          c.fillStyle = "rgba(10,11,22,0.35)"; c.beginPath(); c.ellipse(p.x, p.y - tray.size * 0.12, tray.size * 0.34, tray.size * 0.13, 0, 0, 7); c.fill();
          return;
        }
        var hv = hover === o || focused === o;
        o.lift += ((hv ? 0.5 : 0) - o.lift) * 0.25;
        C.drawKeepsake(c, o.item, p.x, p.y - o.lift * 6, tray.size, dpr, 0.5 + (hv ? 0.15 : 0), 0, -Math.PI / 2, 1, 1);
      });
      c.restore();
      if (tray.maxScroll) {
        var fade = Math.min(56, W * 0.12);
        if (tray.scroll > 1) { var lg = c.createLinearGradient(x0, 0, x0 + fade, 0); lg.addColorStop(0, "rgba(25,27,46,0.95)"); lg.addColorStop(1, "rgba(25,27,46,0)"); c.fillStyle = lg; c.fillRect(x0, top + 4, fade, H - top); }
        if (tray.scroll < tray.maxScroll - 1) { var rg = c.createLinearGradient(x1, 0, x1 - fade, 0); rg.addColorStop(0, "rgba(25,27,46,0.95)"); rg.addColorStop(1, "rgba(25,27,46,0)"); c.fillStyle = rg; c.fillRect(x1 - fade, top + 4, fade, H - top); }
      }
      c.restore();
    }

    function drawInterior(c, t) {
      var R = room(), D = R.door, Wn = R.win, L = R.lamp;
      var dark = 1 - lamp, fl = 0.9 + 0.1 * C.noise2(1.7, t * 5);
      c.save();
      if (doorA > 0) {
        c.beginPath(); c.rect(0, 0, W, H); c.rect(D.x, D.y, D.w, D.h); c.clip("evenodd");
      }
      // wall and floor
      c.fillStyle = "#07080D"; c.fillRect(0, 0, W, H);
      if (lamp > 0) {
        var lg = c.createRadialGradient(L.x, L.bulb, 0, L.x, L.bulb, Math.max(W, H) * 0.75);
        lg.addColorStop(0, "rgba(150,98,62," + lamp + ")"); lg.addColorStop(0.35, "rgba(78,52,38," + lamp + ")"); lg.addColorStop(1, "rgba(24,18,18," + lamp + ")");
        c.fillStyle = lg; c.fillRect(0, 0, W, H);
      }
      c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(0, R.floor, W, H - R.floor);
      c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 1;
      for (var pl = 1; pl < 4; pl++) { var py = R.floor + (H - R.floor) * pl * pl / 16; c.beginPath(); c.moveTo(0, py); c.lineTo(W, py); c.stroke(); }
      // the window: the campsite itself, the same scene you step out into
      c.save(); c.beginPath(); c.rect(Wn.x, Wn.y, Wn.w, Wn.h); c.clip();
      var k = Wn.w / (W * 0.62);
      c.save(); c.translate(Wn.x + Wn.w / 2, Wn.y + Wn.h * 0.7); c.scale(k, k); c.translate(-g.fx, -g.fy);
      drawCamp(c, t, true);
      c.restore();
      c.fillStyle = "rgba(8,9,16," + (0.3 * lamp) + ")"; c.fillRect(Wn.x, Wn.y, Wn.w, Wn.h);
      c.restore();
      c.strokeStyle = lamp > 0.5 ? "#2A1C16" : "#121218"; c.lineWidth = Math.max(4, W * 0.006);
      c.strokeRect(Wn.x, Wn.y, Wn.w, Wn.h);
      c.lineWidth = Math.max(2, W * 0.003); c.beginPath(); c.moveTo(Wn.x + Wn.w / 2, Wn.y); c.lineTo(Wn.x + Wn.w / 2, Wn.y + Wn.h); c.moveTo(Wn.x, Wn.y + Wn.h / 2); c.lineTo(Wn.x + Wn.w, Wn.y + Wn.h / 2); c.stroke();
      // moonlight through the window, clearer once the lamp is off
      c.fillStyle = "rgba(150,168,230," + (0.03 + 0.09 * dark) + ")";
      c.beginPath(); c.moveTo(Wn.x, Wn.y + Wn.h); c.lineTo(Wn.x + Wn.w, Wn.y + Wn.h); c.lineTo(Wn.x + Wn.w * 0.7, R.floor + (H - R.floor) * 0.7); c.lineTo(Wn.x - Wn.w * 0.5, R.floor + (H - R.floor) * 0.7); c.closePath(); c.fill();
      // table and lamp
      c.fillStyle = lamp > 0.5 ? "#2E2018" : "#0E0D12";
      c.fillRect(L.x - L.w * 1.3, L.table, L.w * 2.6, H * 0.018);
      c.fillRect(L.x - L.w * 1.15, L.table, W * 0.006 + 2, R.floor - L.table); c.fillRect(L.x + L.w * 1.15 - W * 0.006 - 2, L.table, W * 0.006 + 2, R.floor - L.table);
      c.fillStyle = lamp > 0.5 ? "#3A2A20" : "#121118";
      c.fillRect(L.x - 2, L.bulb, 4, L.table - L.bulb); c.beginPath(); c.ellipse(L.x, L.table, L.w * 0.3, L.w * 0.07, 0, 0, 7); c.fill();
      var sh = L.w * 0.62;
      c.beginPath(); c.moveTo(L.x - sh * 0.45, L.bulb - sh * 0.75); c.lineTo(L.x + sh * 0.45, L.bulb - sh * 0.75); c.lineTo(L.x + sh * 0.8, L.bulb); c.lineTo(L.x - sh * 0.8, L.bulb); c.closePath();
      c.fillStyle = lamp > 0.02 ? "rgba(" + Math.round(120 + 120 * lamp) + "," + Math.round(90 + 110 * lamp) + "," + Math.round(70 + 80 * lamp) + ",1)" : "#18161C"; c.fill();
      if (lamp > 0) {
        c.globalCompositeOperation = "lighter";
        var bg = c.createRadialGradient(L.x, L.bulb + 4, 0, L.x, L.bulb + 4, L.w * 2.2);
        bg.addColorStop(0, "rgba(255,214,150," + (0.6 * lamp) + ")"); bg.addColorStop(1, "rgba(255,180,100,0)");
        c.fillStyle = bg; c.beginPath(); c.arc(L.x, L.bulb + 4, L.w * 2.2, 0, 7); c.fill();
        c.globalCompositeOperation = "source-over";
      }
      // the door, and the firelight at its edges once the room is dark
      c.fillStyle = lamp > 0.5 ? "#2C1E17" : "#0B0B10"; c.fillRect(D.x - 6, D.y - 6, D.w + 12, D.h + 6);
      c.restore();
      if (doorA < 1) {
        var open = doorA * 1.3, fw = D.w * Math.cos(open), skew = D.w * Math.sin(open) * 0.1;
        c.beginPath(); c.moveTo(D.x, D.y); c.lineTo(D.x + fw, D.y - skew); c.lineTo(D.x + fw, D.y + D.h + skew * 0.4); c.lineTo(D.x, D.y + D.h); c.closePath();
        c.fillStyle = lamp > 0.5 ? "#4A3326" : "#14121A"; c.fill();
        if (doorA === 0) {
          c.strokeStyle = lamp > 0.5 ? "rgba(30,20,14,0.6)" : "rgba(40,40,56,0.7)"; c.lineWidth = 1.5;
          c.strokeRect(D.x + D.w * 0.14, D.y + D.h * 0.06, D.w * 0.72, D.h * 0.38); c.strokeRect(D.x + D.w * 0.14, D.y + D.h * 0.52, D.w * 0.72, D.h * 0.4);
          c.fillStyle = lamp > 0.5 ? "#B8924E" : "#3A3646"; c.beginPath(); c.arc(D.x + D.w * 0.86, D.y + D.h * 0.52, Math.max(3, D.w * 0.04), 0, 7); c.fill();
        }
      }
      if (seam > 0 && doorA < 0.6) {
        var a = seam * fl * (1 - doorA / 0.6);
        c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
        for (var pass = 0; pass < 2; pass++) {
          c.strokeStyle = "rgba(255,150,70," + (pass ? 0.75 * a : 0.16 * a) + ")"; c.lineWidth = pass ? 1.6 : 9;
          c.beginPath(); c.moveTo(D.x, D.y + D.h); c.lineTo(D.x + D.w, D.y + D.h); c.moveTo(D.x + D.w, D.y + D.h * 0.04); c.lineTo(D.x + D.w, D.y + D.h); c.stroke();
        }
        var fg = c.createLinearGradient(0, D.y + D.h, 0, D.y + D.h + (H - D.y - D.h) * 0.8);
        fg.addColorStop(0, "rgba(255,140,60," + (0.22 * a) + ")"); fg.addColorStop(1, "rgba(255,140,60,0)");
        c.fillStyle = fg; c.beginPath(); c.moveTo(D.x, D.y + D.h); c.lineTo(D.x + D.w, D.y + D.h); c.lineTo(D.x + D.w * 1.5, H); c.lineTo(D.x - D.w * 0.3, H); c.closePath(); c.fill();
        c.restore();
      }
    }

    function draw() {
      if (!g) return;
      var c = ctx, t = T;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      var showCamp = phase === "camp" || phase === "door";
      if (showCamp) {
        var zoomP = phase === "door" ? C.clamp((T - phaseT - 0.6) / 1.7, 0, 1) : 1;
        var camScale = phase === "door" && !reduce ? 1.14 - 0.14 * easeInOut(zoomP) : 1;
        c.save();
        if (camScale !== 1) { c.translate(W / 2, H * 0.55); c.scale(camScale, camScale); c.translate(-W / 2, -H * 0.55); }
        drawCamp(c, t);
        c.restore();
      }
      if (phase !== "camp") {
        if (phase === "door") {
          var p = C.clamp((T - phaseT - 0.6) / 1.7, 0, 1), D = room().door;
          if (reduce) { c.globalAlpha = 1 - C.clamp((T - phaseT) / 0.8, 0, 1); drawInterior(c, t); c.globalAlpha = 1; }
          else {
            var e = easeInOut(p), z = 1 + e * e * (W / D.w) * 1.3, cx = D.x + D.w / 2, cy = D.y + D.h * 0.55;
            c.save(); c.globalAlpha = 1 - C.smooth(0.7, 1, p);
            c.translate(cx, cy); c.scale(z, z); c.translate(-cx, -cy); drawInterior(c, t); c.restore(); c.globalAlpha = 1;
          }
        } else drawInterior(c, t);
      }
      c.drawImage(vign, 0, 0, W, H);
    }

    function drawCamp(c, t, through) {
      drawSkyAndLand(c, t);
      parts.draw(c, 1);
      var list = [], heldO = hold ? hold.o : tapHeld;
      placedList().forEach(function (o) { var p = g.fromNorm(o.u, o.v); list.push({ o: o, x: p.x, y: p.y }); });
      if (kb) { var kp = g.fromNorm(kb.o.u, kb.o.v); list.push({ o: kb.o, x: kp.x, y: kp.y }); }
      list.forEach(function (L) { L.s = sizeAt(L.y); L.light = view === "night" ? 0 : view === "lit" ? 1 : g.light(L.x, L.y, strength); if (!view) L.o.light = L.light; shadow(c, L.x, L.y, L.s, L.light, Math.max(0, L.o.lift)); });
      list.push({ fire: true, y: g.fy });
      list.sort(function (a, b) { return a.y - b.y; });
      for (var i = 0; i < list.length; i++) {
        var L = list[i];
        if (L.fire) { C.drawFire(c, g, reduce ? t * 0.3 : t, strength); continue; }
        keepsake(c, L.o, L.x, L.y, L.s, L.light);
      }
      if (puffs.length) {
        for (var k = puffs.length - 1; k >= 0; k--) { var pf = puffs[k]; pf.life += 1 / 60; if (pf.life > pf.max) { puffs.splice(k, 1); continue; } pf.x += pf.vx / 60; pf.y += pf.vy / 60; c.fillStyle = "rgba(170,160,150," + (0.35 * (1 - pf.life / pf.max)) + ")"; c.beginPath(); c.arc(pf.x, pf.y, 1.6, 0, 7); c.fill(); }
      }
      c.globalCompositeOperation = "lighter"; parts.draw(c, 0); c.globalCompositeOperation = "source-over";
      if (through) return;
      drawTray(c);
      if (heldO && g) {
        var hx = heldO.x, hy = heldO.y, hs, hl;
        if (hold && hy > g.hy && !(tray.open && hy > tray.top + 6)) { hs = sizeAt(hy); hl = g.light(hx, hy, strength); heldO.light = hl; shadow(c, hx, hy, hs, hl, 1); }
        else { hs = tray.size * 1.05; hl = 0.5; }
        keepsake(c, heldO, hx, hy, hs, hl);
        if (tapHeld === heldO) label(c, heldO, hx, hy, hs);
      }
      var lo = hold ? null : (labelO && T < labelUntil ? labelO : null) || (focused && phase === "camp" ? focused : null) || hover;
      if (lo && lo !== heldO) { var lp = objPos(lo), ls = lo.placed || (kb && kb.o === lo) ? sizeAt(lp.y) : tray.size; label(c, lo, lp.x, lp.y, ls); }
    }

    // ---------------------------------------------------------------- loop
    function step(dt) {
      T += dt;
      fireClock += dt * (reduce ? 0.3 : 1);
      var build = campT0 === null ? 0.35 : 0.35 + 0.65 * C.smooth(0, 18, T - campT0);
      strength = C.fireIntensity(fireClock) * build;
      flicker = reduce ? 1 : 0.86 + 0.28 * C.noise2(3.3, T * 6);
      parts.step(g, dt, T, strength, low ? 16 : 26);
      if (!reduce) clouds.forEach(function (cl) { cl.x += cl.v * dt; if (cl.x > W + 40) cl.x = -cl.w - 40; });
      // arrival timeline
      if (phase === "lamp") { if (T - phaseT > 0.8 && !promptEl.textContent) prompt("Turn off the lamp."); }
      if (phase === "dark") {
        lamp = reduce ? 0 : Math.max(0, 1 - (T - phaseT) / 0.5);
        seam = C.smooth(1.0, 2.2, T - phaseT);
        if (seam > 0.2 && doorBtn.hidden) { doorBtn.hidden = false; prompt("Open the door."); say("Firelight shows around the door."); }
      }
      if (phase === "door") {
        lamp = 0; seam = 1; doorA = reduce ? 1 : C.clamp((T - phaseT) / 0.9, 0, 1);
        if (T - phaseT > (reduce ? 0.9 : 2.4)) go("camp");
      }
      // keepsakes: warmth follows light slowly; a set-down object settles
      order.forEach(function (o) {
        var M = C.MATERIALS[o.item.material], target = (o.placed || (kb && kb.o === o) || (hold && hold.o === o)) ? o.light : 0;
        o.warm += (target - o.warm) * Math.min(1, dt / M.lag);
        if (o.placed && !(kb && kb.o === o)) {
          if (reduce) o.lift = 0;
          else { var acc = -230 * o.lift - 20 * o.liftV; o.liftV += acc * dt; o.lift += o.liftV * dt; if (Math.abs(o.lift) < 0.002 && Math.abs(o.liftV) < 0.02) { o.lift = 0; o.liftV = 0; } }
        }
      });
      tray.a += ((tray.open ? 1 : 0) - tray.a) * (reduce ? 1 : Math.min(1, dt * 12));
      tray.top = H - tray.h * tray.a;
      if (S) S.update(dt, strength);
      // hint
      var hint = "";
      if (phase === "camp") {
        if (hintStage === 0 && !tray.open && !placedList().length) hint = "Open the backpack.";
        else if (hintStage === 1 && !placedList().length && !hold && !tapHeld) hint = coarse ? "Drag something up into the light, or tap it, then the ground." : "Drag something into the light.";
        else if (hintStage === 2 && T < hintUntil) hint = "Move it closer to the fire, or further away.";
      }
      if (hintEl.textContent !== hint) { hintEl.textContent = hint; hintEl.classList.toggle("is-on", !!hint); }
    }

    var lastAria = 0;
    function frame(now) {
      raf = 0;
      if (!running) return;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; frames++;
      step(dt); draw();
      syncHits();
      if (T - lastAria > 3) { lastAria = T; describeScene(); }
      api.frames = frames;
      raf = requestAnimationFrame(frame);
    }
    function setRunning() {
      var want = visible && onscreen;
      if (want && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!want && running) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; setRunning(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { onscreen = es[0].isIntersecting; setRunning(); }, { threshold: 0 }).observe(root);
    if ("ResizeObserver" in window) { var rt = 0; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(resize, 80); }).observe(root); }
    else window.addEventListener("resize", resize);
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", function (e) { reduce = e.matches; parts.max = reduce ? 0 : low ? 34 : 64; });

    // -------------------------------------------------------------- start
    var saved = load();
    resize();
    if (saved && saved.arrived) {
      (saved.placed || []).forEach(function (p) { var o = objs[p.id]; if (o) { o.placed = true; o.u = +p.u || 0; o.v = +p.v || 0; } });
      phase = "camp"; campT0 = -6; arrivalEl.hidden = true; packBtn.hidden = false; resetBtn.hidden = false;
      hintStage = placedList().length ? 3 : 0;
      order.forEach(function (o) { if (o.placed) { var p = g.fromNorm(o.u, o.v); o.light = g.light(p.x, p.y, 0.9); o.warm = o.light; } });
    }
    refresh(); setRunning();

    var api = {
      frames: 0,
      state: function () {
        return { phase: phase, tray: tray.open, strength: +strength.toFixed(3), held: hold ? hold.o.item.id : tapHeld ? tapHeld.item.id : kb ? kb.o.item.id : null,
          placed: placedList().map(function (o) { return [o.item.id, +o.light.toFixed(2), +o.warm.toFixed(2)]; }), pack: packCount(),
          focus: document.activeElement && (document.activeElement.getAttribute("aria-label") || document.activeElement.className), live: liveEl.textContent, size: [W, H], fps: 0 };
      },
      skip: function () { go("camp", true); },
      place: function (id, u, v) { var o = objs[id], p = g.fromNorm(u, v); setDown(o, p.x, p.y, "quiet"); o.lift = 0; },
      settle: function () { order.forEach(function (o) { if (o.placed) { o.lift = 0; o.liftV = 0; o.warm = o.light; } }); },
      screen: function (id) { var o = objs[id], p = objPos(o), r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; },
      geometry: function () { return g; },
      strength: function () { return strength; },
      phase: function () { return phase; },
      fire: function () { return { x: g.fx, y: g.fy, rx: g.Rx * g.reach(strength), ry: g.Ry * g.reach(strength) }; },
      clock: function () { return fireClock; },
      view: function (v) { view = v || null; draw(); },
      tray: function (v) { openTray(!!v, true); tray.a = v ? 1 : 0; tray.top = H - tray.h * tray.a; },
      canvas: cv
    };
    window.__nc = api;
    return api;
  }

  window.NightCampsite = { mount: mount };
})();
