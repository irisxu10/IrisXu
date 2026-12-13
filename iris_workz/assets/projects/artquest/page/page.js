/* ArtQuest at Getty: project page behaviour.
   1. Turn-over specimen cards (section 02).
   2. "Play a round": a one-player, three-round Matching & Competing adaptation (2026).
   3. Artwork record list in the project notes.
   No network requests, no storage, no personal data. Everything below runs offline. */
(function () {
  "use strict";

  var IMG = "../assets/projects/artquest/art/";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Facts come from each work's official Getty collection record (checked 13 December 2026).
     Images: Getty Open Content Program, CC0. "from"/"to" are the years used for the 2026
     "close in date" game rule (within 40 years; a simplification, not an art-historical period); "about 1895–1900" spans both years. */
  var ART = {
    "vase-of-flowers": {
      title: "Vase of Flowers", artist: "Jan van Huysum", nationality: "Dutch", date: "1722", from: 1722, to: 1722,
      medium: "Oil on panel", size: "80.3 × 61 cm", accession: "82.PB.70", record: "103REY", w: 751, h: 1000,
      alt: "A tall bouquet in a terracotta urn on a stone ledge: tulips, roses, poppies and a crown imperial lily against a dark olive background, with a small bird’s nest of eggs at the lower right.",
      q: "Which flower would you remove first, and would the picture still work?"
    },
    "fruit-piece": {
      title: "Fruit Piece", artist: "Jan van Huysum", nationality: "Dutch", date: "1722", from: 1722, to: 1722,
      medium: "Oil on panel", size: "80 × 61 cm", accession: "82.PB.71", record: "103RF0", w: 756, h: 1000,
      alt: "Grapes, peaches, plums, a split pomegranate and pink and red flowers heaped on a stone ledge before a garden urn and trees.",
      q: "Find the ripest piece of fruit. How can you tell?"
    },
    "irises": {
      title: "Irises", artist: "Vincent van Gogh", nationality: "Dutch", date: "1889", from: 1889, to: 1889,
      medium: "Oil on canvas", size: "74.3 × 94.3 cm", accession: "90.PA.20", record: "103JNH", w: 1000, h: 789,
      alt: "A dense bed of blue-violet irises and sharp green leaves crowds the frame, one white iris at the left, over orange-brown earth.",
      q: "Look for the single white iris. Why might it be there?"
    },
    "young-italian-woman-at-a-table": {
      title: "Young Italian Woman at a Table", artist: "Paul Cézanne", nationality: "French", date: "about 1895–1900", from: 1895, to: 1900,
      medium: "Oil on canvas", size: "92.1 × 73.5 cm", accession: "99.PA.40", record: "108FPZ", w: 793, h: 1000,
      alt: "A young woman in a white blouse and yellow shawl leans her head on one hand, her elbow on a table covered with a patterned red and green cloth.",
      q: "What do you think she is looking at?"
    },
    "self-portrait-yawning": {
      title: "Self-Portrait, Yawning", artist: "Joseph Ducreux", nationality: "French", date: "by 1783", from: 1783, to: 1783,
      medium: "Oil on canvas", size: "117.8 × 90.8 cm", accession: "71.PA.56", record: "103RBX", w: 781, h: 1000,
      alt: "A man in a red coat and white cap stretches one arm high above his head and yawns, mouth wide open, eyes squeezed shut.",
      q: "Try the pose. Which part of it is hardest to hold?"
    },
    "rembrandt-laughing": {
      title: "Rembrandt Laughing", artist: "Rembrandt Harmensz. van Rijn", nationality: "Dutch", date: "about 1628", from: 1628, to: 1628,
      medium: "Oil on copper", size: "22.2 × 17.1 cm", accession: "2013.60", record: "103QTM", w: 773, h: 1000,
      alt: "A young man with curly hair, in a metal gorget and dark red cloak, laughs openly against a pale grey wall.",
      q: "Cover his mouth with your hand. Is he still laughing?"
    },
    "rue-mosnier-with-flags": {
      title: "The Rue Mosnier with Flags", artist: "Édouard Manet", nationality: "French", date: "1878", from: 1878, to: 1878,
      medium: "Oil on canvas", size: "65.4 × 80 cm", accession: "89.PA.71", record: "103RJM", w: 1000, h: 808,
      alt: "A Paris street seen from above, hung with red, white and blue flags; a man on crutches walks along the left side, carriages further up the road.",
      q: "If you could step into this street, where would you stand?"
    },
    "pinceloup-de-la-grange": {
      title: "Charles-François Pinceloup de la Grange", artist: "Jean-Baptiste Perronneau", nationality: "French", date: "1747", from: 1747, to: 1747,
      medium: "Oil on canvas", size: "65.1 × 54.3 cm", accession: "84.PA.664", record: "103RG7", w: 820, h: 1000,
      alt: "Half-length portrait of a man in a powdered grey wig, a brown velvet coat over a blue and gold embroidered waistcoat, looking off to the right.",
      q: "What would he say if he turned to face you?"
    },
    "the-signal": {
      title: "The Signal", artist: "John William Godward", nationality: "British", date: "1899", from: 1899, to: 1899,
      medium: "Oil on canvas", size: "66 × 46.4 cm", accession: "79.PA.148", record: "103RFJ", w: 692, h: 1000,
      alt: "A woman in a red dress sits on a white marble balustrade, shading her eyes with one hand as she looks out over blue water and cypress trees.",
      q: "What is she waiting to see?"
    },
    "exaltation-of-the-cross": {
      title: "The Exaltation of the Cross", artist: "Juan de Valdés Leal", nationality: "Spanish", date: "about 1680", from: 1680, to: 1680,
      medium: "Oil on canvas", size: "62.9 × 107.6 cm", accession: "2006.20", record: "10994F", w: 1000, h: 572,
      alt: "A crowd of clergy, soldiers and onlookers gathers around a tall wooden cross in a dim, smoky outdoor scene with banners at the right.",
      q: "Find one person who isn’t looking at the cross."
    }
  };

  var RECORD = "https://www.getty.edu/art/collection/object/";

  /* ---------------------------------------------------------------- 1 · turn-over cards */
  function initFlips() {
    var buttons = document.querySelectorAll(".aq .aq-flip");
    Array.prototype.forEach.call(buttons, function (btn) {
      var label = btn.getAttribute("aria-label") || "";
      var base = label.replace(/\.\s*Turn over$/, "");
      btn.addEventListener("click", function () {
        var back = btn.getAttribute("aria-pressed") !== "true";
        var front = btn.querySelector(".aq-face--front");
        var rear = btn.querySelector(".aq-face--back");
        btn.setAttribute("aria-pressed", back ? "true" : "false");
        btn.setAttribute("aria-label", base + (back ? ". Showing the back. Turn back" : ". Turn over"));
        front.hidden = back;
        rear.hidden = !back;
        var shown = back ? rear : front;
        if (!REDUCED) {
          shown.classList.remove("is-turning");
          void shown.offsetWidth;
          shown.classList.add("is-turning");
        }
      });
    });
  }

  /* ---------------------------------------------------------------- 2 · try a round */
  var ROUNDS = ["vase-of-flowers", "rue-mosnier-with-flags", "pinceloup-de-la-grange"];
  var START_HAND = ["fruit-piece", "irises", "young-italian-woman-at-a-table", "self-portrait-yawning", "rembrandt-laughing"];
  var PERIOD_YEARS = 40;
  var REASONS = [
    { id: "artist", label: "Same artist", points: 5 },
    { id: "period", label: "Close in date", points: 4 },
    { id: "nationality", label: "Artist nationality", points: 3 },
    { id: "medium", label: "Same medium", points: 2 },
    { id: "creative", label: "My own argument", points: 0 }
  ];

  function reasonById(id) {
    for (var i = 0; i < REASONS.length; i++) if (REASONS[i].id === id) return REASONS[i];
    return null;
  }

  function yearsApart(a, b) {
    return Math.max(0, Math.max(a.from, b.from) - Math.min(a.to, b.to));
  }

  // Returns { ok: bool, why: string } for one factual reason.
  function judge(reason, pub, card) {
    if (reason === "artist") {
      return pub.artist === card.artist
        ? { ok: true, why: "both are by " + pub.artist + "." }
        : { ok: false, why: pub.title + " is by " + pub.artist + "; " + card.title + " is by " + card.artist + "." };
    }
    if (reason === "period") {
      var gap = yearsApart(pub, card);
      return gap <= PERIOD_YEARS
        ? { ok: true, why: gap === 0 ? "both are dated " + pub.date + "." : pub.date + " and " + card.date + " are within the game’s " + PERIOD_YEARS + "-year rule." }
        : { ok: false, why: pub.date + " and " + card.date + " are about " + gap + " years apart; the game’s rule is " + PERIOD_YEARS + "." };
    }
    if (reason === "nationality") {
      return pub.nationality === card.nationality
        ? { ok: true, why: "the Getty records list both artists as " + pub.nationality + "." }
        : { ok: false, why: pub.artist + " is listed as " + pub.nationality + "; " + card.artist + " as " + card.nationality + "." };
    }
    if (reason === "medium") {
      return pub.medium.toLowerCase() === card.medium.toLowerCase()
        ? { ok: true, why: "both are " + pub.medium.toLowerCase() + "." }
        : { ok: false, why: pub.medium + " and " + card.medium.toLowerCase() + " are different media." };
    }
    return { ok: false, why: "" };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function artCard(id, opts) {
    var a = ART[id];
    var card = el("span", "aq-card aq-card--art" + (opts && opts.extra ? " " + opts.extra : ""));
    card.appendChild(el("span", "aq-card-kind", opts && opts.kind ? opts.kind : "Artwork"));
    var frame = el("span", "aq-card-art");
    var img = document.createElement("img");
    img.src = IMG + id + ".jpg";
    img.width = a.w;
    img.height = a.h;
    img.alt = opts && opts.alt ? a.alt : "";
    img.decoding = "async";
    frame.appendChild(img);
    card.appendChild(frame);
    card.appendChild(el("span", "aq-card-title", a.title));
    card.appendChild(el("span", "aq-card-artist", a.artist + " · " + a.date));
    return card;
  }

  function initGame() {
    var root = document.querySelector(".aq [data-aq-game]");
    if (!root) return;

    var state;

    root.innerHTML = "";
    var bar = el("div", "aq-game-bar");
    var status = el("p", "aq-game-status");
    status.setAttribute("aria-live", "polite");
    var restart = el("button", "aq-textbtn", "Restart");
    restart.type = "button";
    bar.appendChild(status);
    bar.appendChild(restart);

    var board = el("div", "aq-game-board");
    root.appendChild(bar);
    root.appendChild(board);

    function reset(focusTarget) {
      state = { round: 0, hand: START_HAND.slice(), card: null, reason: null, score: 0, log: [], played: false, revealed: false };
      render(focusTarget);
    }

    function setStatus() {
      if (state.round >= ROUNDS.length) {
        status.textContent = "Game over · Score " + state.score;
      } else {
        status.textContent = "Round " + (state.round + 1) + " of " + ROUNDS.length + " · Score " + state.score;
      }
    }

    function render(focusTarget) {
      setStatus();
      board.innerHTML = "";
      board.classList.toggle("is-waiting", !state.revealed && state.round < ROUNDS.length);
      if (state.round >= ROUNDS.length) {
        renderSummary();
        focusIn(focusTarget);
        return;
      }

      var pubId = ROUNDS[state.round];
      var pub = ART[pubId];

      // public card
      var pubCol = el("div", "aq-game-public");
      var pubHead = el("p", "aq-game-label", "Public card");
      pubHead.id = "aq-pub-h";
      pubHead.tabIndex = -1;
      pubCol.appendChild(pubHead);
      var pubFig = el("figure", "aq-game-pubcard");
      if (state.revealed) {
        pubFig.appendChild(artCard(pubId, { alt: true, kind: "Public card · round " + (state.round + 1), extra: REDUCED ? "" : "is-turning" }));
        pubCol.appendChild(pubFig);
        pubCol.appendChild(el("p", "aq-game-q", pub.q));
      } else {
        var turn = el("button", "aq-turn");
        turn.type = "button";
        var backCard = el("span", "aq-card aq-card--back");
        var mark = el("span", "aq-cb-mark", "Art");
        mark.appendChild(el("i", null, "Quest"));
        backCard.appendChild(mark);
        backCard.setAttribute("aria-hidden", "true");
        turn.appendChild(backCard);
        turn.appendChild(el("span", "aq-turn-label", "Turn over the public card"));
        turn.addEventListener("click", function () {
          state.revealed = true;
          render("#aq-pub-h");
        });
        pubFig.appendChild(turn);
        pubCol.appendChild(pubFig);
      }
      board.appendChild(pubCol);

      // hand
      var handCol = el("div", "aq-game-hand");
      var handHead = el("h3", "aq-game-label", state.revealed ? "Your hand: choose a card" : "Your hand: five cards to play from");
      handHead.id = "aq-hand-h";
      handHead.tabIndex = -1;
      handCol.appendChild(handHead);
      var list = el("ul", "aq-hand");
      list.setAttribute("aria-labelledby", "aq-hand-h");
      state.hand.forEach(function (id) {
        var a = ART[id];
        var li = el("li", "aq-hand-item");
        var b = el("button", "aq-hand-btn");
        b.type = "button";
        b.setAttribute("aria-pressed", state.card === id ? "true" : "false");
        b.setAttribute("aria-label", a.title + ", " + a.artist + ", " + a.date);
        b.dataset.id = id;
        b.disabled = state.played || !state.revealed;
        b.appendChild(artCard(id, {}));
        b.addEventListener("click", function () {
          state.card = state.card === id ? null : id;
          render(".aq-hand-btn[data-id='" + id + "']");
        });
        li.appendChild(b);
        list.appendChild(li);
      });
      handCol.appendChild(list);

      // comparison of the two cards' record facts
      if (state.card) {
        var c = ART[state.card];
        var t = el("table", "aq-compare-table");
        var cap = el("caption", null, "Compare the record facts");
        t.appendChild(cap);
        var thead = el("thead");
        var hr = el("tr");
        hr.appendChild(el("th", null, ""));
        var th1 = el("th", null, pub.title); th1.scope = "col";
        var th2 = el("th", null, c.title); th2.scope = "col";
        hr.appendChild(th1); hr.appendChild(th2);
        thead.appendChild(hr);
        t.appendChild(thead);
        var tb = el("tbody");
        [["Artist", "artist"], ["Nationality", "nationality"], ["Date", "date"], ["Medium", "medium"]].forEach(function (row) {
          var tr = el("tr");
          var th = el("th", null, row[0]); th.scope = "row";
          tr.appendChild(th);
          tr.appendChild(el("td", null, pub[row[1]]));
          tr.appendChild(el("td", null, c[row[1]]));
          tb.appendChild(tr);
        });
        t.appendChild(tb);
        handCol.appendChild(t);
      }

      if (!state.revealed) {
        var steps = el("ol", "aq-howto");
        steps.setAttribute("aria-label", "How a round works");
        [["Turn over", "the public card"], ["Choose", "the card from your hand that belongs with it"], ["Say why", "and see what the records show"]].forEach(function (s, i) {
          var li = el("li");
          li.appendChild(el("span", "aq-howto-n", String(i + 1)));
          var t = el("span", "aq-howto-t");
          t.appendChild(el("b", null, s[0] + " "));
          t.appendChild(document.createTextNode(s[1]));
          li.appendChild(t);
          steps.appendChild(li);
        });
        handCol.appendChild(steps);
        board.appendChild(handCol);
        focusIn(focusTarget);
        return;
      }

      // reasons
      var fs = el("fieldset", "aq-reasons");
      fs.disabled = state.played || !state.revealed;
      fs.appendChild(el("legend", null, "Your reason: choose one"));
      REASONS.forEach(function (r) {
        var lab = el("label", "aq-reason");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = "aq-reason";
        input.value = r.id;
        input.checked = state.reason === r.id;
        input.addEventListener("change", function () {
          state.reason = r.id;
          updatePlay();
        });
        lab.appendChild(input);
        lab.appendChild(el("span", "aq-reason-t", r.label));
        lab.appendChild(el("span", "aq-reason-p", r.points ? r.points + " pts" : "talk it over"));
        fs.appendChild(lab);
      });
      handCol.appendChild(fs);

      var actions = el("div", "aq-game-actions");
      var play = el("button", "aq-btn aq-btn--solid", "Play this match");
      play.type = "button";
      var hint = el("p", "aq-game-hint");
      hint.id = "aq-play-hint";
      play.setAttribute("aria-describedby", "aq-play-hint");
      function updatePlay() {
        var ready = !!(state.card && state.reason);
        play.disabled = !ready || state.played;
        hint.textContent = state.played ? "" : !state.revealed ? "Turn over the public card to begin." : ready ? "Ready when you are." : !state.card && !state.reason ? "Choose a card and a reason." : !state.card ? "Now choose a card from your hand." : "Now choose a reason.";
      }
      play.addEventListener("click", playMatch);
      actions.appendChild(play);
      actions.appendChild(hint);
      if (!state.played) handCol.appendChild(actions);
      updatePlay();

      if (state.played) handCol.appendChild(renderResult());

      board.appendChild(handCol);
      focusIn(focusTarget);
    }

    function focusIn(target) {
      if (!target) return;
      var f = board.querySelector(target);
      if (f) f.focus();
    }

    function playMatch() {
      if (!state.card || !state.reason || state.played) return;
      var pub = ART[ROUNDS[state.round]];
      var card = ART[state.card];
      var r = reasonById(state.reason);
      var entry = { pub: ROUNDS[state.round], card: state.card, reason: r.id, points: 0, ok: false, why: "", also: [] };
      if (r.id !== "creative") {
        var verdict = judge(r.id, pub, card);
        entry.ok = verdict.ok;
        entry.why = verdict.why;
        entry.points = verdict.ok ? r.points : 0;
      }
      // other factual reasons this pair shares (shown as information; they never add points)
      ["artist", "period", "nationality", "medium"].forEach(function (id) {
        if (id === r.id) return;
        if (judge(id, pub, card).ok) entry.also.push(reasonById(id).label.toLowerCase());
      });
      state.score += entry.points;
      state.log.push(entry);
      state.played = true;
      render(".aq-result-h");
    }

    function renderResult() {
      var e = state.log[state.log.length - 1];
      var r = reasonById(e.reason);
      var box = el("div", "aq-result" + (e.reason === "creative" ? " aq-result--talk" : e.ok ? " aq-result--ok" : " aq-result--miss"));
      var h = el("h3", "aq-result-h");
      h.tabIndex = -1;
      if (e.reason === "creative") h.textContent = "Make your case";
      else if (e.ok) h.textContent = r.label + ": +" + e.points;
      else h.textContent = "Not quite: " + r.label.toLowerCase() + " doesn’t hold";
      box.appendChild(h);

      if (e.reason === "creative") {
        box.appendChild(el("p", null, "Say out loud why " + ART[e.card].title + " belongs with " + ART[e.pub].title + ". In the table game the other players decide whether your argument earns 1–5 points. Playing alone, there’s no one to agree, so the web round leaves it unscored rather than pretend to judge it."));
      } else {
        box.appendChild(el("p", null, e.ok ? "Yes, " + e.why : e.why.charAt(0).toUpperCase() + e.why.slice(1)));
      }
      if (e.also.length) {
        box.appendChild(el("p", "aq-result-also", "This pair also shares: " + e.also.join(", ") + ". One reason per match, so these don’t add points."));
      } else if (e.reason !== "creative" && !e.ok) {
        box.appendChild(el("p", "aq-result-also", "No record fact links this pair, so this match calls for your own argument."));
      }

      var next = el("button", "aq-btn aq-btn--solid", state.round + 1 < ROUNDS.length ? "Next round" : "See your game");
      next.type = "button";
      next.addEventListener("click", function () {
        state.hand = state.hand.filter(function (id) { return id !== state.card; });
        state.round += 1;
        state.card = null;
        state.reason = null;
        state.played = false;
        state.revealed = false;
        render(state.round < ROUNDS.length ? ".aq-turn" : ".aq-summary-h");
      });
      box.appendChild(next);
      return box;
    }

    function renderSummary() {
      var wrap = el("div", "aq-summary");
      var h = el("h3", "aq-summary-h", "Your game: " + state.score + " point" + (state.score === 1 ? "" : "s"));
      h.tabIndex = -1;
      wrap.appendChild(h);
      var ol = el("ol", "aq-summary-list");
      state.log.forEach(function (e, i) {
        var li = el("li", "aq-summary-item");
        var pair = el("span", "aq-summary-pair");
        pair.appendChild(artCard(e.pub, { kind: "Round " + (i + 1) }));
        pair.appendChild(artCard(e.card, { kind: "You played" }));
        li.appendChild(pair);
        var r = reasonById(e.reason);
        var txt = e.reason === "creative" ? r.label + ": unscored, for discussion" : r.label + (e.ok ? ": +" + e.points : ": 0");
        li.appendChild(el("p", "aq-summary-t", txt));
        ol.appendChild(li);
      });
      wrap.appendChild(ol);
      wrap.appendChild(el("p", "aq-summary-q", "Which match would you defend to a friend, whatever it scored?"));
      var again = el("button", "aq-btn aq-btn--solid", "Play again");
      again.type = "button";
      again.addEventListener("click", function () { reset(".aq-turn"); });
      wrap.appendChild(again);
      board.appendChild(wrap);
    }

    restart.addEventListener("click", function () { reset(".aq-turn"); });

    reset();
    // expose for automated checks only (read-only snapshot)
    root.aqState = function () { return JSON.parse(JSON.stringify(state)); };
  }

  /* ---------------------------------------------------------------- 3 · records list */
  function initSources() {
    var list = document.querySelector(".aq [data-aq-sources]");
    if (!list) return;
    Object.keys(ART).forEach(function (id) {
      var a = ART[id];
      var li = el("li");
      var link = el("a", null, a.title);
      link.href = RECORD + a.record;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.appendChild(el("span", "visually-hidden", " (Getty collection record, opens in a new tab)"));
      li.appendChild(link);
      li.appendChild(document.createTextNode(" — " + a.artist + ", " + a.date + ". " + a.medium + ". " + a.accession + "."));
      list.appendChild(li);
    });
  }

  function start() {
    initFlips();
    initGame();
    initSources();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
