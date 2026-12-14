// About page — Practice Continuum.
// A continuous position p in [0, 4] across five anchor states. Pointer
// x over the practice line sets p freely (fragments blend between
// neighbours); buttons, arrow keys, taps and swipes move between anchors.
// The visible text always shows the nearest state. Without JS the first
// state is shown and the page reads normally.
(function () {
  "use strict";

  var root = document.querySelector("[data-continuum]");
  if (!root) return;

  var band = root.querySelector("[data-continuum-band]");
  var labels = Array.prototype.slice.call(root.querySelectorAll(".ab-cont-label"));
  var frames = Array.prototype.slice.call(root.querySelectorAll(".ab-cont-frame"));
  var texts = Array.prototype.slice.call(root.querySelectorAll(".ab-cont-text"));
  var stage = root.querySelector("[data-continuum-frames]");
  var N = labels.length - 1;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var current = 0;   // rendered position
  var target = 0;    // where it is heading
  var shown = -1;    // index of the visible text
  var raf = 0;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function render() {
    root.style.setProperty("--p", current.toFixed(4));
    var still = reduce.matches;
    // a true cross-dissolve: the lower fragment stays opaque underneath,
    // the next one fades in over it (frames are stacked in order)
    var base = Math.min(N, Math.floor(current)), frac = current - base;
    for (var i = 0; i <= N; i++) {
      var on = clamp(1 - Math.abs(current - i), 0, 1);
      var f = frames[i];
      f.style.opacity = i === base ? "1" : i === base + 1 ? frac.toFixed(3) : "0";
      // a small crop drift while a fragment fades: closer as it arrives
      f.style.transform = still ? "" :
        "translateX(" + ((i - current) * 2.2).toFixed(2) + "%) scale(" + (1.045 - 0.045 * on).toFixed(4) + ")";
      labels[i].style.setProperty("--on", on.toFixed(3));
    }
    var nearest = Math.round(current);
    if (nearest !== shown) {
      shown = nearest;
      texts.forEach(function (t, k) { t.hidden = k !== nearest; });
      labels.forEach(function (b, k) { b.setAttribute("aria-pressed", k === nearest ? "true" : "false"); });
    }
  }

  function tick() {
    raf = 0;
    var d = target - current;
    if (Math.abs(d) < 0.002) { current = target; render(); return; }
    current += d * 0.16;
    render();
    raf = requestAnimationFrame(tick);
  }

  function go(p, immediate) {
    target = clamp(p, 0, N);
    if (immediate || reduce.matches) {
      // reduced motion: no blending, the state changes at once
      current = reduce.matches ? Math.round(target) : target;
      target = current;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      render();
      return;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // pointer x across the label centres (10% → 90% of the band) → p
  function positionFromX(clientX) {
    var r = band.getBoundingClientRect();
    var x0 = r.left + r.width * 0.1;
    var x1 = r.left + r.width * 0.9;
    return clamp((clientX - x0) / (x1 - x0), 0, 1) * N;
  }

  var dragging = false;
  band.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" || dragging) go(positionFromX(e.clientX));
  });
  band.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") { dragging = true; go(positionFromX(e.clientX)); }
  });
  // leaving the line (or lifting a finger) settles on the nearest state
  function release() {
    dragging = false;
    go(Math.round(target));
  }
  band.addEventListener("pointerup", release);
  band.addEventListener("pointercancel", release);
  band.addEventListener("pointerleave", release);

  labels.forEach(function (b, i) {
    b.addEventListener("click", function () { go(i); });
  });

  // Arrow keys move between anchors; focus follows.
  root.querySelector(".ab-cont-labels").addEventListener("keydown", function (e) {
    var i = Math.round(target), next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = Math.min(N, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = N;
    if (next === null) return;
    e.preventDefault();
    go(next);
    labels[next].focus();
  });

  // Swipe on the fragment: one step per swipe; vertical scrolling is kept.
  var sx = null, sy = null;
  stage.style.touchAction = "pan-y";
  stage.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse") return;
    sx = e.clientX; sy = e.clientY;
  });
  stage.addEventListener("pointerup", function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) go(Math.round(target) + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", function () { sx = sy = null; });

  if (reduce.addEventListener) reduce.addEventListener("change", function () { go(Math.round(target), true); });

  go(0, true);
})();
