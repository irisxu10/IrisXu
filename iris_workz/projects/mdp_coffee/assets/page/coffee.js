/* What's in Your Coffee Cup? — page behaviour.
   Wires the 2025 generator (cup-generator.js) to the page: controls, the live readout,
   the one-value illustrations in "Translating a cup into data", the flavor compass,
   "Pour again" in the archive, cups kept for this visit, and the layer diagram.
   No storage of any kind: kept cups live in memory until the tab is closed. */
(function () {
  "use strict";
  var CC = window.CoffeeCup;
  var root = document.querySelector(".cc");
  if (!root || !CC || !window.p5) return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, el) { return (el || root).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };

  var DEFAULTS = { volume: 450, shots: 1, time: 25, flavor: "not_sure", brew: "none", mood: "none", weather: "none", date: "", showDate: true };
  var BASE = { volume: 350, shots: 2, time: 30, flavor: "spices" }; // held still in the one-value illustrations

  function newSeed() { return Math.floor(Math.random() * 1e9); }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ---------- build option lists from the generator's own tables ---------- */
  var form = $("#cc-form");
  var flavorBox = $("[data-cc-flavors]");
  CC.FLAVORS.forEach(function (f) {
    var label = document.createElement("label");
    label.className = "cc-flavor";
    var dot = f.rgb ? ' style="background: rgb(' + f.rgb.join(",") + ')"' : "";
    label.innerHTML = '<input type="radio" name="flavor" value="' + f.key + '"' + (f.key === DEFAULTS.flavor ? " checked" : "") + '>' +
      '<span class="cc-dot' + (f.rgb ? "" : " cc-dot--any") + '"' + dot + ' aria-hidden="true"></span><span>' + f.label + "</span>";
    flavorBox.appendChild(label);
  });
  function fillSelect(name, items) {
    var sel = form.elements[name];
    items.forEach(function (it) {
      var o = document.createElement("option");
      if (Array.isArray(it)) { o.value = it[0]; o.textContent = it[0] + "  " + it[1]; } else { o.value = it; o.textContent = it; }
      sel.appendChild(o);
    });
  }
  fillSelect("brew", CC.BREWS);
  fillSelect("mood", CC.MOODS);
  fillSelect("weather", CC.WEATHERS);

  /* ---------- form <-> cup ---------- */
  function readCup() {
    var el = form.elements;
    return {
      volume: el.volume.value, shots: el.shots.value, time: el.time.value,
      flavor: (form.querySelector('input[name="flavor"]:checked') || {}).value || "not_sure",
      brew: el.brew.value, mood: el.mood.value, weather: el.weather.value,
      date: el.date.value, showDate: el.showDate.checked
    };
  }
  function writeCup(c) {
    var el = form.elements;
    ["volume", "shots", "time"].forEach(function (k) {
      var v = CC.derive(c)[k];
      el[k].value = v; el[k + "-n"].value = v;
    });
    var r = form.querySelector('input[name="flavor"][value="' + c.flavor + '"]');
    if (r) r.checked = true;
    el.brew.value = c.brew || "none"; el.mood.value = c.mood || "none"; el.weather.value = c.weather || "none";
    el.date.value = c.date || ""; el.showDate.checked = c.showDate !== false;
  }

  // range and number box stay in step; number boxes are clamped to the 2025 slider range on commit
  $$("input[type=range]", form).forEach(function (range) {
    var num = form.elements[range.name + "-n"];
    range.addEventListener("input", function () { num.value = range.value; schedule(); });
    num.addEventListener("input", function () { if (num.value !== "" && isFinite(+num.value)) { range.value = num.value; schedule(); } });
    num.addEventListener("change", function () {
      var r = CC.RANGES[range.name];
      var n = parseFloat(num.value), v = isFinite(n) ? Math.min(r.max, Math.max(r.min, Math.round(n))) : +range.value;
      num.value = v; range.value = v; schedule();
    });
  });
  form.addEventListener("change", function (e) { if (e.target.type !== "range" && e.target.type !== "number") schedule(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  /* ---------- readout ---------- */
  // canvas angle (y grows downward) -> plain words
  function direction(a) {
    var names = ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"];
    var arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
    var k = Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 4)) % 8;
    return arrows[k] + " " + names[k];
  }
  var last = null;
  function readout(cup, res) {
    var d = res.derived;
    var vals = {
      time: fmt(d.time) + " min", spreadX: fmt(d.spreadX) + " px",
      volume: fmt(d.volume) + " ml", spreadY: fmt(d.spreadY) + " px",
      strength: fmt(d.shots) + " / " + fmt(d.volume), marks: fmt(res.particles),
      flavor: d.flavor.label.toLowerCase(),
      dir: d.flavor.key === "not_sure" ? "every way" : direction(res.angle)
    };
    Object.keys(vals).forEach(function (k) {
      var b = $('[data-r="' + k + '"]');
      if (!b) return;
      b.classList.toggle("is-changed", !!last && last[k] !== vals[k]);
      b.textContent = vals[k];
    });
    last = vals;
    canvasLabel(cup, d, res);
  }
  function canvasLabel(cup, d, res) {
    if (!ctrl) return;
    var where = d.flavor.key === "not_sure" ? "scattered in every direction in random colours" : "in " + d.flavor.label.toLowerCase() + " colour";
    ctrl.canvas.setAttribute("aria-label", "Generated coffee record: " + fmt(res.particles) + " small stains " + where +
      ", " + fmt(d.spreadX) + " pixels wide and " + fmt(d.spreadY) + " pixels tall, from " + fmt(d.volume) + " ml, " +
      fmt(d.shots) + " shot" + (d.shots === 1 ? "" : "s") + " and " + fmt(d.time) + " minutes.");
  }

  /* ---------- drawing ---------- */
  var ctrl = null, seed = newSeed(), timer = 0;
  var canvasBox = $("#cc-canvas"), status = $("[data-cc-status]");
  function say(msg) { status.textContent = msg; clearTimeout(say.t); say.t = setTimeout(function () { status.textContent = ""; }, 3000); }

  function draw() {
    if (!ctrl) return;
    var cup = readCup();
    readout(cup, ctrl.draw(cup, seed));
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(draw, 90); }

  function pour(newCup) {
    seed = (newCup && newCup.seed) || newSeed();
    if (newCup) writeCup(newCup);
    if (reduceMotion || !ctrl) { draw(); return; }
    canvasBox.classList.add("is-pouring");
    setTimeout(function () { draw(); canvasBox.classList.remove("is-pouring"); }, 300);
  }

  /* ---------- actions ---------- */
  var shelf = $("[data-cc-shelf]"), shelfList = $("[data-cc-shelf-list]"), kept = [];
  form.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cc-action]");
    if (!b || !ctrl) return;
    var a = b.getAttribute("data-cc-action");
    if (a === "pour") pour();
    if (a === "reset") { writeCup(Object.assign({}, DEFAULTS, { date: today() })); last = null; pour(); say("Back to the 2025 starting values."); }
    if (a === "download") {
      ctrl.canvas.toBlob(function (blob) {
        var url = URL.createObjectURL(blob), link = document.createElement("a");
        link.href = url; link.download = "my_coffee_visualization.png";
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }, "image/png");
      say("Saved as my_coffee_visualization.png");
    }
    if (a === "record") keep();
  });

  function keep() {
    var cup = readCup(), small = document.createElement("canvas");
    small.width = small.height = 224;
    small.getContext("2d").drawImage(ctrl.canvas, 0, 0, 224, 224);
    kept.unshift({ cup: cup, seed: seed, src: small.toDataURL("image/png") });
    if (kept.length > 12) kept.pop();
    renderShelf();
    say("Kept. " + kept.length + " cup" + (kept.length === 1 ? "" : "s") + " on your shelf.");
  }
  function renderShelf() {
    shelf.hidden = kept.length === 0;
    shelfList.innerHTML = "";
    kept.forEach(function (k, i) {
      var d = CC.derive(k.cup), li = document.createElement("li"), btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Pour this cup again: " + fmt(d.volume) + " ml, " + fmt(d.shots) + " shots, " + fmt(d.time) + " min, " + d.flavor.label);
      btn.innerHTML = '<img alt="" src="' + k.src + '">';
      btn.addEventListener("click", function () { pour(Object.assign({}, k.cup, { seed: k.seed })); say("Back on the canvas."); });
      li.appendChild(btn);
      shelfList.appendChild(li);
    });
  }

  // archive: pour a 2025 cup into the generator
  $$("[data-cc-cup]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cup = JSON.parse(btn.getAttribute("data-cc-cup"));
      var gen = $("#cc-generate");
      gen.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      pour(cup);
      say("Poured: " + cup.date + ", " + CC.derive(cup).flavor.label + ".");
      $("#cc-volume").focus({ preventScroll: true });
    });
  });

  /* ---------- flavor compass (from the generator's angle table) ---------- */
  var svg = $("[data-cc-compass]");
  if (svg) {
    var NS = "http://www.w3.org/2000/svg", out = "";
    out += '<circle r="96" fill="none" stroke="#EAE4DF"/><circle r="3" fill="#2A221E"/>';
    CC.FLAVORS.forEach(function (f) {
      if (!f.rgb) return;
      var a = f.angle, x = Math.cos(a), y = Math.sin(a), c = "rgb(" + f.rgb.join(",") + ")";
      out += '<line x1="0" y1="0" x2="' + (x * 96).toFixed(1) + '" y2="' + (y * 96).toFixed(1) + '" stroke="' + c + '" stroke-width="2"/>';
      out += '<circle cx="' + (x * 96).toFixed(1) + '" cy="' + (y * 96).toFixed(1) + '" r="7" fill="' + c + '"/>';
      var tx = x * 116, ty = y * 116 + 4, anchor = Math.abs(x) < 0.3 ? "middle" : (x > 0 ? "start" : "end");
      out += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + anchor + '">' + f.label + "</text>";
    });
    svg.insertAdjacentHTML("beforeend", out);
    void NS;
  }

  /* ---------- strength counts ---------- */
  $$("[data-cc-count]").forEach(function (s) {
    var c = Object.assign({}, BASE, JSON.parse(s.getAttribute("data-cc-count")));
    s.textContent = "· " + fmt(Math.floor(CC.derive(c).density) + (CC.derive(c).density % 1 ? 1 : 0)) + " marks";
  });

  /* ---------- layer diagram ---------- */
  var layers = $("[data-cc-layers]"), toggle = $("[data-cc-layers-toggle]");
  if (layers && toggle) {
    toggle.addEventListener("click", function () {
      var together = layers.getAttribute("data-state") !== "together";
      layers.setAttribute("data-state", together ? "together" : "apart");
      toggle.setAttribute("aria-pressed", String(together));
      toggle.textContent = together ? "Take the layers apart" : "Put the layers together";
    });
  }

  /* ---------- start ---------- */
  form.elements.date.value = today();
  CC.mount(canvasBox, function (c) {
    ctrl = c;
    canvasBox.removeAttribute("aria-busy");
    draw();
    // the one-value illustrations, drawn once with a fixed seed so only the value differs
    var minis = $$("[data-cc-mini]");
    var i = 0;
    (function next() {
      if (i >= minis.length) return;
      var img = minis[i++];
      img.src = ctrl.snapshot(Object.assign({}, BASE, JSON.parse(img.getAttribute("data-cc-mini"))), 2025, 300);
      setTimeout(next, 0);
    })();
  });
})();
