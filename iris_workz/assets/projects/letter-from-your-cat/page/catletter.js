// A Letter from Your Cat — page behaviour (2026 digital adaptation).
//
// Lays out the original 2024 glyphs (glyphs.js) by the poster's rules:
// each word is written top to bottom as one vertical run of glyphs, words
// follow each other down a column, and columns are read left to right.
// Everything is client-side; nothing is sent anywhere.

(function () {
  "use strict";

  var GLYPHS = window.CAT_SCRIPT_GLYPHS;
  if (!GLYPHS) {
    console.error("catletter.js: CAT_SCRIPT_GLYPHS is missing (load glyphs.js first).");
    return;
  }

  var SVG_NS = "http://www.w3.org/2000/svg";
  var LETTER_GAP = 30;   // glyph units between letters of one word (nearly touching, as in the poster)
  var WORD_GAP = 360;    // glyph units between words in a column
  var MAX_INPUT = 140;

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // One glyph as an inline SVG, drawn at `scale` px per glyph unit.
  function glyphSvg(letter, scale) {
    var g = GLYPHS[letter];
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + g.w + " " + g.h);
    svg.setAttribute("width", (g.w * scale).toFixed(1));
    svg.setAttribute("height", (g.h * scale).toFixed(1));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    g.d.forEach(function (d) {
      var path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  // "Hello, Iris!" → { lines: [[["H","E","L","L","O"],["I","R","I","S"]]], skipped: [",", "!"] }
  function parse(text) {
    var skipped = [];
    var lines = String(text).toUpperCase().split(/\n/).map(function (line) {
      return line.split(/\s+/).map(function (word) {
        var letters = [];
        for (var i = 0; i < word.length; i++) {
          var ch = word[i];
          if (GLYPHS[ch]) {
            letters.push(ch);
          } else if (skipped.indexOf(ch) === -1) {
            skipped.push(ch);
          }
        }
        return letters;
      }).filter(function (letters) { return letters.length > 0; });
    }).filter(function (words) { return words.length > 0; });
    return { lines: lines, skipped: skipped };
  }

  function wordHeight(word) {
    return word.reduce(function (sum, ch) { return sum + GLYPHS[ch].h; }, 0) + LETTER_GAP * (word.length - 1);
  }

  // Words → columns. A column fills top to bottom until the next word would
  // pass maxUnits; a new line in the input always starts a new column.
  function columnsFor(lines, maxUnits) {
    var columns = [];
    lines.forEach(function (words) {
      var col = null;
      var used = 0;
      words.forEach(function (word) {
        var h = wordHeight(word);
        if (!col || used + WORD_GAP + h > maxUnits) {
          col = [];
          columns.push(col);
          used = 0;
        } else {
          used += WORD_GAP;
        }
        col.push(word);
        used += h;
      });
    });
    return columns;
  }

  // Renders text into `target` (replacing its content). Returns the parse.
  function write(target, text, options) {
    var scale = options.scale;
    var parsed = parse(text);
    var columns = columnsFor(parsed.lines, options.maxUnits);
    var animate = options.animate && !reducedMotion();
    var index = 0;

    target.textContent = "";
    target.classList.toggle("is-drawing", !!animate);
    target.style.setProperty("--cl-letter-gap", (LETTER_GAP * scale).toFixed(1) + "px");
    target.style.setProperty("--cl-word-gap", (WORD_GAP * scale).toFixed(1) + "px");

    columns.forEach(function (col) {
      var colEl = document.createElement("div");
      colEl.className = "cl-col";
      col.forEach(function (word) {
        var wordEl = document.createElement("div");
        wordEl.className = "cl-word";
        word.forEach(function (ch) {
          var cell = document.createElement("span");
          cell.className = "cl-g";
          cell.style.setProperty("--i", String(Math.min(index, 40)));
          cell.appendChild(glyphSvg(ch, scale));
          var label = document.createElement("span");
          label.className = "cl-g-label";
          label.setAttribute("aria-hidden", "true");
          label.textContent = ch;
          cell.appendChild(label);
          wordEl.appendChild(cell);
          index++;
        });
        colEl.appendChild(wordEl);
      });
      target.appendChild(colEl);
    });

    var readable = parsed.lines.map(function (words) {
      return words.map(function (w) { return w.join(""); }).join(" ");
    }).join(" / ");
    target.setAttribute("role", "img");
    target.setAttribute("aria-label", readable ? "Cat script reading: " + readable : "Empty");
    return parsed;
  }

  // ---------------------------------------------------------------- hero
  function setupHero() {
    var stage = document.getElementById("cl-hero-script");
    if (!stage) return;
    var small = window.matchMedia("(max-width: 640px)").matches;
    write(stage, "A\nLETTER\nFROM\nYOUR\nCAT", { scale: small ? 0.088 : 0.15, maxUnits: 99999, animate: true });
    stage.setAttribute("aria-label", "Cat script reading: A LETTER FROM YOUR CAT");
  }

  // ------------------------------------------------------------ alphabet
  function setupAlphabet() {
    var grid = document.getElementById("cl-alphabet-grid");
    var big = document.getElementById("cl-specimen-glyph");
    var bigLetter = document.getElementById("cl-specimen-letter");
    var bigMarks = document.getElementById("cl-specimen-marks");
    if (!grid || !big) return;

    var buttons = [];
    function show(letter) {
      big.textContent = "";
      big.appendChild(glyphSvg(letter, 0.42));
      big.setAttribute("aria-label", "Glyph for " + letter);
      bigLetter.textContent = letter;
      var n = GLYPHS[letter].d.length;
      bigMarks.textContent = n + (n === 1 ? " mark" : " marks");
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.letter === letter ? "true" : "false");
      });
    }

    Object.keys(GLYPHS).forEach(function (letter) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cl-key";
      b.dataset.letter = letter;
      b.setAttribute("aria-label", "Letter " + letter);
      b.setAttribute("aria-pressed", "false");
      var glyph = document.createElement("span");
      glyph.className = "cl-key-glyph";
      glyph.appendChild(glyphSvg(letter, 0.105));
      var latin = document.createElement("span");
      latin.className = "cl-key-latin";
      latin.setAttribute("aria-hidden", "true");
      latin.textContent = letter;
      b.appendChild(glyph);
      b.appendChild(latin);
      b.addEventListener("click", function () { show(letter); });
      b.addEventListener("focus", function () { show(letter); });
      b.addEventListener("mouseenter", function () { show(letter); });
      grid.appendChild(b);
      buttons.push(b);
    });

    // Arrow keys move through the grid as well as Tab.
    grid.addEventListener("keydown", function (e) {
      var i = buttons.indexOf(document.activeElement);
      if (i === -1) return;
      var cols = Math.max(1, Math.round(grid.clientWidth / buttons[0].offsetWidth));
      var next = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      buttons[Math.max(0, Math.min(buttons.length - 1, next))].focus();
    });

    show("K");
  }

  // ---------------------------------------------------------- translator
  function setupTranslator() {
    var form = document.getElementById("cl-writer");
    var input = document.getElementById("cl-input");
    var out = document.getElementById("cl-output");
    var note = document.getElementById("cl-note");
    var latin = document.getElementById("cl-show-latin");
    var clear = document.getElementById("cl-clear");
    if (!form || !input || !out) return;

    var timer = null;
    function scaleNow() { return window.matchMedia("(max-width: 640px)").matches ? 0.1 : 0.16; }

    function render(animate) {
      var text = input.value.slice(0, MAX_INPUT);
      var parsed = write(out, text, { scale: scaleNow(), maxUnits: 3700, animate: animate });
      var count = parsed.lines.reduce(function (n, words) {
        return n + words.reduce(function (m, w) { return m + w.length; }, 0);
      }, 0);
      out.classList.toggle("is-empty", count === 0);
      var msg = count === 0
        ? "Type letters A–Z to see them written."
        : count + (count === 1 ? " letter" : " letters") + " written, top to bottom, columns left to right.";
      if (parsed.skipped.length) {
        msg += " Not part of the alphabet, left out: " + parsed.skipped.map(function (c) { return c === " " ? "space" : c; }).join(" ") + ".";
      }
      note.textContent = msg;
    }

    input.addEventListener("input", function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { render(false); }, 120);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      render(true);
    });
    if (clear) {
      clear.addEventListener("click", function () {
        input.value = "";
        render(false);
        input.focus();
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-cl-example]"), function (b) {
      b.addEventListener("click", function () {
        input.value = b.getAttribute("data-cl-example");
        render(true);
      });
    });
    if (latin) {
      latin.addEventListener("change", function () {
        out.classList.toggle("is-labelled", latin.checked);
      });
      out.classList.toggle("is-labelled", latin.checked);
    }

    var resizeTimer = null;
    var lastSmall = window.matchMedia("(max-width: 640px)").matches;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        var small = window.matchMedia("(max-width: 640px)").matches;
        if (small !== lastSmall) {
          lastSmall = small;
          render(false);
          setupHero();
        }
      }, 150);
    });

    render(false);
  }

  function setupFinal() {
    var box = document.getElementById("cl-final");
    if (!box) return;
    ["K", "N", "S"].forEach(function (letter) {
      box.appendChild(glyphSvg(letter, 0.3));
    });
  }

  function init() {
    setupHero();
    setupFinal();
    setupAlphabet();
    setupTranslator();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
