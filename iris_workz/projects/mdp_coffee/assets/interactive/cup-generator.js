/* What's in Your Coffee Cup? — the generator.
 *
 * Original: Iris Xiaomeng Xu, Dev 4, ArtCenter, Spring 2025 (p5.js 1.4.0, sketch.js,
 * https://irisxu10.github.io/XXU_Artcenter/Dev4_Coffee/). The external original is untouched.
 *
 * 2026 adaptation for the portfolio page. The mapping, the particle algorithm and the
 * drawing are the 2025 code, ported to p5 instance mode so nothing leaks into the page.
 * What changed, and why:
 *   1. Seeded randomness. Every cup has a seed, so a cup can be redrawn exactly; moving a
 *      slider redraws the SAME cup with the new value, which makes each parameter's
 *      effect visible. "Generate" picks a new seed, like the original button.
 *   2. Bug fix: in 2025 `angles[flavor] || random(TWO_PI)` treated Vegetative's angle (0)
 *      as missing, so Vegetative cups pointed in a random direction. It now points at 0
 *      rad (to the right) as the angle table intended. Set VEGETATIVE_2025_BUG = true to
 *      reproduce the original behaviour.
 *   3. Inputs are clamped to the original slider ranges (the 2025 number boxes accepted
 *      any value, and 0 ml divided by zero).
 *   4. The duplicate first drawParticles() (plain ellipses), which the second definition
 *      always overrode, is dropped. The stain-shaped version is the one that ran in 2025.
 * Exposes one object, window.CoffeeCup. Needs p5 (loaded before this file). */
(function () {
  "use strict";

  var VEGETATIVE_2025_BUG = false;
  var SIZE = 600; // the 2025 canvas, in CSS pixels; drawn at pixel density 2 (1200 px PNG)

  // Ranges of the 2025 sliders.
  var RANGES = {
    volume: { min: 20, max: 710, value: 450, unit: "ml" },
    shots: { min: 1, max: 6, value: 1, unit: "" },
    time: { min: 1, max: 120, value: 25, unit: "min" }
  };

  // 2025 flavor table: direction (radians, canvas y grows downward) and colour.
  var FLAVORS = [
    { key: "not_sure", label: "Not sure", angle: null, rgb: null },
    { key: "floral", label: "Floral", angle: -2 * Math.PI / 3, rgb: [255, 182, 193] },
    { key: "fruity", label: "Fruity", angle: -Math.PI / 2, rgb: [255, 99, 71] },
    { key: "sour", label: "Sour", angle: -Math.PI / 3, rgb: [255, 215, 0] },
    { key: "vegetative", label: "Vegetative", angle: 0, rgb: [34, 139, 34] },
    { key: "other", label: "Other", angle: Math.PI / 6, rgb: [0, 191, 255] },
    { key: "roasted", label: "Roasted", angle: Math.PI / 2, rgb: [139, 69, 19] },
    { key: "spices", label: "Spices", angle: 2 * Math.PI / 3, rgb: [210, 105, 30] },
    { key: "nutty", label: "Nutty / Cocoa", angle: Math.PI, rgb: [160, 82, 45] },
    { key: "sweet", label: "Sweet", angle: -5 * Math.PI / 6, rgb: [255, 140, 0] }
  ];
  var FLAVOR_BY_KEY = {};
  FLAVORS.forEach(function (f) { FLAVOR_BY_KEY[f.key] = f; });

  var BREWS = ["Espresso", "Cold Brew", "Batch Brew", "Pour Over", "French Press"];
  var MOODS = [["😊", "Happy"], ["😐", "Neutral"], ["😞", "Sad"], ["😌", "Relaxed"], ["😝", "Excited"], ["🌿", "Calm"], ["🧠", "Focused"]];
  var WEATHERS = [["☀️", "Sunny"], ["🌧️", "Rainy"], ["⛅", "Cloudy"], ["❄️", "Snowy"], ["🌬️", "Windy"]];

  function clamp(v, r) {
    v = parseFloat(v);
    if (!isFinite(v)) v = r.value;
    return Math.min(r.max, Math.max(r.min, v));
  }

  function lin(v, a, b, c, d) { return c + (v - a) * (d - c) / (b - a); } // p5 map(), unclamped like 2025

  // The 2025 mapping, as numbers. Used by the drawing and by the page's readout.
  function derive(cup) {
    var volume = clamp(cup.volume, RANGES.volume);
    var shots = clamp(cup.shots, RANGES.shots);
    var time = clamp(cup.time, RANGES.time);
    var f = FLAVOR_BY_KEY[cup.flavor] || FLAVOR_BY_KEY.not_sure;
    return {
      volume: volume, shots: shots, time: time, flavor: f,
      spreadX: lin(time, 0, 60, 10, 250),
      spreadY: lin(volume, 0, 500, 20, 300),
      strength: shots / volume,
      density: lin(shots / volume, 0.002, 0.1, 1200, 8000)
    };
  }

  /* Draw one cup into g (the p5 instance or a p5.Graphics). p supplies random/noise/color. */
  function drawCup(p, g, cup, seed) {
    var d = derive(cup);
    p.randomSeed(seed);
    p.noiseSeed(seed);

    g.push();
    g.background(255);
    drawAxis(g);

    var angle;
    if (d.flavor.key === "not_sure") angle = p.random(p.TWO_PI);
    else if (VEGETATIVE_2025_BUG) angle = d.flavor.angle || p.random(p.TWO_PI);
    else angle = d.flavor.angle;

    var particles = createParticles(p, angle, d.spreadX, d.spreadY, d.density, d.flavor);
    drawParticles(p, g, particles);
    drawInfo(g, cup);
    g.pop();
    return { particles: particles.length, angle: angle, derived: d };
  }

  function drawAxis(g) {
    g.stroke(0, 50);
    g.strokeWeight(2);
    var axisLength = SIZE * 0.5;
    var xCenter = SIZE / 2, yBottom = SIZE - 50;
    g.line(xCenter - axisLength / 2, yBottom, xCenter + axisLength / 2, yBottom);
    g.line(xCenter - axisLength / 2, yBottom, xCenter - axisLength / 2 + 3, yBottom - 3);
    g.line(xCenter - axisLength / 2, yBottom, xCenter - axisLength / 2 + 3, yBottom + 3);
    g.line(xCenter + axisLength / 2, yBottom, xCenter + axisLength / 2 - 3, yBottom - 3);
    g.line(xCenter + axisLength / 2, yBottom, xCenter + axisLength / 2 - 3, yBottom + 3);
    g.textSize(8);
    g.textAlign(g.CENTER, g.TOP);
    g.fill(0, 100);
    g.text("Time to Enjoy (min)", xCenter, yBottom + 12);

    var yCenter = SIZE / 2, xLeft = 50;
    g.line(xLeft, yCenter - axisLength / 2, xLeft, yCenter + axisLength / 2);
    g.line(xLeft, yCenter - axisLength / 2, xLeft - 3, yCenter - axisLength / 2 + 3);
    g.line(xLeft, yCenter - axisLength / 2, xLeft + 3, yCenter - axisLength / 2 + 3);
    g.line(xLeft, yCenter + axisLength / 2, xLeft - 3, yCenter + axisLength / 2 - 3);
    g.line(xLeft, yCenter + axisLength / 2, xLeft + 3, yCenter + axisLength / 2 - 3);
    g.textAlign(g.CENTER, g.BOTTOM);
    g.text("Total Volume (ml)", xLeft, yCenter - axisLength / 2 - 10);
  }

  function createParticles(p, angle, spreadX, spreadY, density, flavor) {
    var temp = [], sumX = 0, sumY = 0, i, r, theta, x, y, size, alpha, c;
    var cx = SIZE / 2, cy = SIZE / 2;

    if (flavor.key === "not_sure") {
      // "Not Sure": random colours, particles spread out from the centre in every direction
      for (i = 0; i < density; i++) {
        r = p.random(0, spreadY / 2);
        theta = p.random(p.TWO_PI);
        x = cx + r * Math.cos(theta) + p.random(-spreadX / 4, spreadX / 4);
        y = cy + r * Math.sin(theta) + p.random(-spreadY / 4, spreadY / 4);
        x += p.noise(x * 0.01) * 20 - 10;
        y += p.noise(y * 0.01) * 20 - 10;
        size = p.random(3, 7);
        alpha = lin(r, 0, spreadY / 2, 220, 50);
        c = p.color(p.random(255), p.random(255), p.random(255), alpha);
        temp.push({ x: x, y: y, size: size, c: c });
        sumX += x; sumY += y;
      }
    } else {
      for (i = 0; i < density; i++) {
        r = p.random(5, spreadY);
        theta = angle + p.random(-Math.PI / 8, Math.PI / 8);
        x = cx + r * Math.cos(theta) + p.random(-spreadX / 2, spreadX / 2);
        y = cy + r * Math.sin(theta) + p.random(-spreadY / 2, spreadY / 2);
        var n = p.noise(x * 0.01, y * 0.01) * 20 - 10;
        x += n; y += n;
        y += lin(r, 0, spreadY, 0, 40); // drift downward with distance, like a drip
        size = p.random(3, 7);
        alpha = lin(r, 0, spreadY, 220, 50);
        c = p.color(flavor.rgb[0], flavor.rgb[1], flavor.rgb[2], alpha);
        temp.push({ x: x, y: y, size: size, c: c });
        sumX += x; sumY += y;
      }
    }

    // centre the whole field on the canvas (2025 divides by density, not by the count)
    var offX = cx - sumX / density, offY = cy - sumY / density;
    return temp.map(function (q) { return { x: q.x + offX, y: q.y + offY, size: q.size, c: q.c }; });
  }

  // Stain-shaped particles: a closed curve through 5–9 jittered points.
  function drawParticles(p, g, particles) {
    g.noStroke();
    for (var k = 0; k < particles.length; k++) {
      var q = particles[k];
      g.fill(q.c);
      var numPoints = Math.floor(p.random(5, 10));
      var radius = q.size * p.random(0.3, 1.0);
      g.beginShape();
      for (var i = 0; i < numPoints; i++) {
        var a = lin(i, 0, numPoints, 0, p.TWO_PI);
        var rOffset = p.random(-radius * 0.5, radius * 0.5);
        g.curveVertex(q.x + (radius + rOffset) * Math.cos(a), q.y + (radius + rOffset) * Math.sin(a));
      }
      g.endShape(g.CLOSE);
    }
  }

  // Date, weather, mood and brew method are written on the card; they do not change the marks.
  function drawInfo(g, cup) {
    g.noStroke();
    g.textSize(14);
    g.fill(50);
    g.textAlign(g.LEFT, g.TOP);
    var line = [];
    if (cup.showDate !== false && cup.date) line.push(cup.date);
    if (cup.weather && cup.weather !== "none") line.push(cup.weather);
    if (cup.mood && cup.mood !== "none") line.push(cup.mood);
    if (line.length) g.text(line.join("  "), 20, 20);
    if (cup.brew && cup.brew !== "none") {
      g.textAlign(g.RIGHT, g.TOP);
      g.text("Brew Method: " + cup.brew, SIZE - 20, 20);
    }
  }

  /* Mount a generator in `container`. Returns a controller once p5 is ready (via onReady). */
  function mount(container, onReady) {
    return new window.p5(function (p) {
      var scratch = null;
      p.setup = function () {
        var c = p.createCanvas(SIZE, SIZE);
        p.pixelDensity(2);
        c.elt.setAttribute("role", "img");
        p.angleMode(p.RADIANS);
        p.noLoop();
        p.background(255);
        onReady({
          canvas: c.elt,
          draw: function (cup, seed) { return drawCup(p, p, cup, seed); },
          // Render a cup off screen and return a data URL (for small illustrations).
          snapshot: function (cup, seed, px) {
            if (!scratch) { scratch = p.createGraphics(SIZE, SIZE); scratch.pixelDensity(1); }
            drawCup(p, scratch, cup, seed);
            if (!px || px >= SIZE) return scratch.elt.toDataURL("image/png");
            var out = document.createElement("canvas");
            out.width = out.height = px;
            out.getContext("2d").drawImage(scratch.elt, 0, 0, px, px);
            return out.toDataURL("image/png");
          }
        });
      };
      p.draw = function () {};
    }, container);
  }

  window.CoffeeCup = {
    SIZE: SIZE, RANGES: RANGES, FLAVORS: FLAVORS, FLAVOR_BY_KEY: FLAVOR_BY_KEY,
    BREWS: BREWS, MOODS: MOODS, WEATHERS: WEATHERS,
    derive: derive, mount: mount
  };
})();
