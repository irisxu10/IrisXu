/* CONO — interactive walkthrough of the final screens.
   Progressive enhancement: without this script every step's text stays visible in
   the list and the stage shows the first screen. With it, the list becomes a set of
   step buttons that drive one screen, a caption and Previous / Next. */
(function () {
  "use strict";

  var walk = document.getElementById("cn-walk");
  if (!walk) return;

  var items = Array.prototype.slice.call(walk.querySelectorAll(".cn-steps > li"));
  var buttons = items.map(function (li) { return li.querySelector(".cn-step"); });
  var img = document.getElementById("cn-walk-img");
  var screen = img.parentNode;
  var nEl = document.getElementById("cn-walk-n");
  var stageEl = document.getElementById("cn-walk-stage");
  var headEl = document.getElementById("cn-walk-heading");
  var textEl = document.getElementById("cn-walk-text");
  var totalEl = document.getElementById("cn-walk-total");
  var prev = document.getElementById("cn-prev");
  var next = document.getElementById("cn-next");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = 0;
  var swapTimer = 0;

  var steps = items.map(function (li) {
    return {
      src: li.getAttribute("data-src"),
      alt: li.getAttribute("data-alt"),
      stage: li.querySelector(".cn-step-stage").textContent,
      title: li.querySelector(".cn-step-title").textContent,
      text: li.querySelector(".cn-step-text").textContent
    };
  });

  // Warm the cache so switching steps never shows an empty frame.
  window.addEventListener("load", function () {
    steps.forEach(function (s) { var i = new Image(); i.src = s.src; });
  });

  function show(index, focusButton) {
    if (index < 0 || index >= steps.length) return;
    var s = steps[index];
    current = index;

    buttons.forEach(function (b, i) {
      if (i === index) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });

    nEl.textContent = String(index + 1);
    stageEl.textContent = s.stage;
    headEl.textContent = s.title;
    textEl.textContent = s.text;
    prev.disabled = index === 0;
    next.disabled = index === steps.length - 1;

    if (img.getAttribute("src") !== s.src) {
      clearTimeout(swapTimer);
      if (reduce) {
        img.src = s.src; img.alt = s.alt;
      } else {
        screen.classList.add("is-swapping");
        swapTimer = setTimeout(function () {
          img.src = s.src; img.alt = s.alt;
          var done = function () { screen.classList.remove("is-swapping"); };
          if (img.complete) requestAnimationFrame(done);
          else { img.onload = done; img.onerror = done; }
        }, 140);
      }
    }

    if (focusButton) buttons[index].focus();
  }

  buttons.forEach(function (b, i) {
    b.addEventListener("click", function () { show(i, false); });
    b.addEventListener("keydown", function (e) {
      var k = e.key, to = -1;
      if (k === "ArrowDown" || k === "ArrowRight") to = Math.min(i + 1, steps.length - 1);
      else if (k === "ArrowUp" || k === "ArrowLeft") to = Math.max(i - 1, 0);
      else if (k === "Home") to = 0;
      else if (k === "End") to = steps.length - 1;
      if (to < 0) return;
      e.preventDefault();
      show(to, true);
    });
  });

  prev.addEventListener("click", function () {
    show(current - 1, false);
    if (prev.disabled) next.focus();
  });
  next.addEventListener("click", function () {
    show(current + 1, false);
    if (next.disabled) prev.focus();
  });

  if (totalEl) totalEl.textContent = String(steps.length);
  walk.classList.add("is-ready");
  show(0, false);
})();
