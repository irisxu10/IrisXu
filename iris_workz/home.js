// Renders the readable HTML project archive into #project-archive-root
// from window.PORTFOLIO_PROJECTS (see project-data.js).
//
// This file only builds DOM for the readable archive. It must stay free
// of canvas, p5.js, Matter.js, scroll animation, physics, or bubble
// behavior — that belongs to sketch.js / ball.js and later phases.

(function () {
  // ---------------------------------------------------------------------
  // Archive — editorial project windows (Portfolio 2027)
  //
  // Each project is an image with a small caption underneath: title, then
  // year · category. Projects render in archiveOrder; style.css gives each
  // archiveSize a fixed span of the 12-column grid (large 6, tall 3,
  // support 4, wide 12), so the mosaic packs in plain DOM order — no per-project
  // placement and no script-driven layout. "flagship" fills a whole row:
  // the image, and beside it a short visible text panel instead of the
  // caption (category · year, title, description, method, View project).
  // ---------------------------------------------------------------------

  var ARCHIVE_SIZES = ["large", "tall", "support", "wide", "flagship"];
  var ARCHIVE_FOCUS = { top: "50% 0%", bottom: "50% 100%", left: "0% 50%", right: "100% 50%" };
  var DEFAULT_RATIO = "4/3";

  function getArchiveSize(project) {
    if (ARCHIVE_SIZES.indexOf(project.archiveSize) !== -1) {
      return project.archiveSize;
    }
    return "support";
  }

  // "w/h" → { css: "w / h", value: w/h }. Anything else falls back to 4/3.
  // archiveSpan (optional): the piece's share of the 12 desktop columns,
  // for rows that are not built from the fixed size spans (e.g. 7 + 5).
  // style.css applies it from 768px up; smaller screens keep the size rules.
  function getArchiveSpan(project) {
    var span = Number(project.archiveSpan);
    return span >= 1 && span <= 12 && Math.floor(span) === span ? span : 0;
  }

  function getArchiveRatio(project) {
    var match = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(project.archiveRatio || DEFAULT_RATIO);
    if (!match || !(+match[1] > 0) || !(+match[2] > 0)) {
      match = [null, "4", "3"];
    }
    return { css: match[1] + " / " + match[2], value: match[1] / match[2] };
  }

  function getArchiveImage(project) {
    var thumb = project.thumbnail;
    if (thumb && thumb.src) {
      return { type: thumb.type || "image", src: thumb.src, alt: thumb.alt || "", mobileSrc: thumb.mobileSrc, mobileRatio: thumb.mobileRatio };
    }
    return project.preview || {};
  }

  function createProjectMedia(project) {
    var media = document.createElement("span");
    media.className = "project-window-media";
    media.style.aspectRatio = getArchiveRatio(project).css;

    var image = getArchiveImage(project);
    var el = null;

    if (image.type === "video") {
      el = document.createElement("video");
      el.src = image.src;
      el.muted = true;
      el.setAttribute("playsinline", "");
      el.setAttribute("preload", "metadata");
      el.setAttribute("aria-hidden", "true");
    } else if (image.src) {
      el = document.createElement("img");
      el.src = image.src;
      // The caption below names the project; the image is described by
      // its alt text for anyone who cannot see it.
      el.alt = image.alt || "";
      el.loading = "lazy";
      el.decoding = "async";
    }

    if (el) {
      if (ARCHIVE_FOCUS[project.archiveFocus]) {
        el.style.objectPosition = ARCHIVE_FOCUS[project.archiveFocus];
      }
      // Optional closer composition for narrow screens (thumbnail.mobileSrc,
      // with its own mobileRatio): a <picture> source, so only one file loads.
      var mobileRatio = image.mobileSrc && el.tagName === "IMG"
        ? /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(image.mobileRatio || "") : null;
      if (mobileRatio) {
        var picture = document.createElement("picture");
        var source = document.createElement("source");
        source.media = "(max-width: 900px)";
        source.srcset = image.mobileSrc;
        picture.appendChild(source);
        picture.appendChild(el);
        media.style.setProperty("--archive-mobile-ratio", mobileRatio[1] + " / " + mobileRatio[2]);
        media.classList.add("has-mobile-image");
        media.appendChild(picture);
      } else {
        media.appendChild(el);
      }
    }

    return media;
  }

  function formatTerm(term) {
    return term ? term.charAt(0).toUpperCase() + term.slice(1) : "";
  }

  function createProjectCaption(project) {
    var caption = document.createElement("span");
    caption.className = "project-window-caption";

    var title = document.createElement("h3");
    title.className = "project-window-title";
    title.id = "project-title-" + project.id;
    title.textContent = project.title;
    caption.appendChild(title);

    var category = project.category || formatTerm((project.keywords || project.lenses || [])[0]);
    var metaParts = [project.year, category].filter(Boolean);
    if (metaParts.length) {
      var meta = document.createElement("span");
      meta.className = "project-window-meta";
      meta.textContent = metaParts.join(" · ");
      caption.appendChild(meta);
    }

    if (project.description) {
      var desc = document.createElement("span");
      desc.className = "visually-hidden";
      desc.id = "project-description-" + project.id;
      desc.textContent = project.description;
      caption.appendChild(desc);
    }

    return caption;
  }

  // Flagship panel: the same one link, with its text visible beside the
  // image. The description doubles as the link's accessible description.
  function createFlagshipPanel(project) {
    var panel = document.createElement("span");
    panel.className = "project-window-panel";

    var labelParts = [project.category, project.year].filter(Boolean);
    if (labelParts.length) {
      var label = document.createElement("span");
      label.className = "project-window-label";
      label.textContent = labelParts.join(" · ");
      panel.appendChild(label);
    }

    var title = document.createElement("h3");
    title.className = "project-window-title";
    title.id = "project-title-" + project.id;
    title.textContent = project.title;
    panel.appendChild(title);

    if (project.description) {
      var desc = document.createElement("span");
      desc.className = "project-window-summary";
      desc.id = "project-description-" + project.id;
      desc.textContent = project.description;
      panel.appendChild(desc);
    }

    if (project.method) {
      var method = document.createElement("span");
      method.className = "project-window-method";
      method.textContent = project.method;
      panel.appendChild(method);
    }

    var cue = document.createElement("span");
    cue.className = "project-window-cue";
    cue.setAttribute("aria-hidden", "true");
    cue.textContent = "View project →";
    panel.appendChild(cue);

    return panel;
  }

  // One link per project: image and caption are both inside it.
  // A record without destination.href (a project whose page is not
  // available) renders the same window without a link, never a guessed one.
  function createProjectLink(project) {
    var destination = project.destination || {};
    var linked = Boolean(destination.href);
    var link = document.createElement(linked ? "a" : "div");
    link.className = linked ? "project-window" : "project-window is-unlinked";
    if (linked) {
      link.href = destination.href;
    }
    link.setAttribute("aria-labelledby", "project-title-" + project.id);

    var describedBy = project.description ? "project-description-" + project.id : "";
    if (linked && destination.external) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      var externalIndicator = document.createElement("span");
      externalIndicator.className = "visually-hidden";
      externalIndicator.id = "project-external-" + project.id;
      externalIndicator.textContent = "Opens in a new tab";
      link.appendChild(externalIndicator);
      describedBy = (describedBy + " " + externalIndicator.id).trim();
    }
    if (!linked) {
      // A plain container: naming it would be ignored (generic role), and
      // its heading and hidden description are read in place anyway.
      link.removeAttribute("aria-labelledby");
    } else if (describedBy) {
      link.setAttribute("aria-describedby", describedBy);
    }

    link.appendChild(createProjectMedia(project));
    link.appendChild(getArchiveSize(project) === "flagship" ? createFlagshipPanel(project) : createProjectCaption(project));
    return link;
  }

  function createProjectEntry(project) {
    var li = document.createElement("li");
    li.className = "project-archive-item";
    li.dataset.projectId = project.id;
    li.dataset.projectTier = getProjectTier(project);
    li.dataset.archiveSize = getArchiveSize(project);
    var span = getArchiveSpan(project);
    if (span) {
      li.dataset.archiveSpan = String(span);
      li.style.setProperty("--archive-span", String(span));
    }

    var article = document.createElement("article");
    article.className = "project-entry";
    article.dataset.accent = project.accent || "";
    article.appendChild(createProjectLink(project));

    li.appendChild(article);
    return li;
  }

  // Portfolio 2027: one unified Archive, in archiveOrder. Work without an
  // archiveOrder follows: selected first, then other, each by order.
  // Hidden work is skipped.
  function renderArchive() {
    var root = document.getElementById("project-archive-root");
    if (!root) {
      console.error("home.js: #project-archive-root was not found in the document. Skipping archive render.");
      return;
    }

    var projects = window.PORTFOLIO_PROJECTS;
    if (!Array.isArray(projects)) {
      console.error("home.js: window.PORTFOLIO_PROJECTS is missing or invalid. Expected an array (see project-data.js). Skipping archive render.");
      return;
    }

    var list = document.createElement("ol");
    list.className = "project-archive-list";

    var visible = getProjectsByTier(projects, "selected").concat(getProjectsByTier(projects, "other"));
    var placed = visible.filter(function (project) { return isFinite(project.archiveOrder); })
      .sort(function (a, b) { return a.archiveOrder - b.archiveOrder; });
    visible = placed.concat(visible.filter(function (project) { return !isFinite(project.archiveOrder); }));

    visible.forEach(function (project) {
      try {
        list.appendChild(createProjectEntry(project));
      } catch (err) {
        console.error("home.js: failed to render project entry" + (project && project.id ? " \"" + project.id + "\"" : "") + ".", err);
      }
    });

    root.appendChild(list);
  }

  // tier is "selected", "other" or "hidden" (not shown). Records without
  // a tier keep their old behaviour: featured === false means hidden,
  // otherwise selected.
  function getProjectTier(project) {
    if (project.tier) return project.tier;
    return project.featured === false ? "hidden" : "selected";
  }

  function getProjectsByTier(projects, tier) {
    return projects
      .filter(function (project) {
        return project && getProjectTier(project) === tier;
      })
      .slice()
      .sort(function (a, b) {
        return a.order - b.order;
      });
  }

  // Renders the three primary navigation bubbles (Archive / About /
  // Writings) into the first-viewport identity layer, from the same
  // window.SITE_NAVIGATION used by renderSiteNavigation() below and by
  // header.js/sketch.js — one content source, three renderers. This is
  // real HTML navigation; the old Canvas-drawn menu text and its click
  // hit-testing are disabled separately in sketch.js.
  function renderPrimaryNavigation() {
    var nav = document.getElementById("home-primary-bubbles");
    if (!nav) {
      console.error("home.js: #home-primary-bubbles was not found in the document. Skipping primary navigation render.");
      return;
    }

    var items = window.SITE_NAVIGATION;
    if (!Array.isArray(items)) {
      console.error("home.js: window.SITE_NAVIGATION is missing or invalid. Expected an array (see nav-data.js). Skipping primary navigation render.");
      return;
    }

    items.forEach(function (item) {
      if (item.hiddenFromNavigation) return;
      var link = document.createElement("a");
      link.className = "home-nav-bubble home-nav-bubble--" + item.id;
      link.href = item.path;
      link.textContent = item.label;
      if (item.id === "archive") {
        link.setAttribute("aria-current", "location");
      }
      nav.appendChild(link);
    });
  }

  // Renders the semantic Archive / About / Writings row inside the
  // Floating Archive section, from window.SITE_NAVIGATION (see
  // nav-data.js). Kept independent of renderArchive() above — a failure
  // here must never prevent the project archive from rendering.
  function renderSiteNavigation() {
    var nav = document.getElementById("archive-site-navigation");
    if (!nav) {
      console.error("home.js: #archive-site-navigation was not found in the document. Skipping site navigation render.");
      return;
    }

    var items = window.SITE_NAVIGATION;
    if (!Array.isArray(items)) {
      console.error("home.js: window.SITE_NAVIGATION is missing or invalid. Expected an array (see nav-data.js). Skipping site navigation render.");
      return;
    }

    var list = document.createElement("ul");
    list.className = "archive-site-navigation-list";

    items.forEach(function (item) {
      if (item.hiddenFromNavigation) return;
      var li = document.createElement("li");
      var link = document.createElement("a");
      link.className = "archive-site-navigation-link";
      link.href = item.path;
      link.textContent = item.label;
      if (item.id === "archive") {
        link.setAttribute("aria-current", "location");
      }
      li.appendChild(link);
      list.appendChild(li);
    });

    nav.appendChild(list);
  }

  // Fixed (not randomized) decorative bubble layout for the transition
  // corridor between the hero and the Floating Archive. Positions are
  // hand-authored, not generated with Math.random(), so the corridor
  // looks identical on every load/refresh. Density and opacity fall off
  // in three unlabeled stages — crossing/bridge (denser, clearer, closer
  // to the hero edge — includes a small hand-authored group with
  // negative/near-zero y so a couple of bubbles read as clipped by the
  // corridor's own top edge, as if continuing from the hero above),
  // dissolving (sparser, corridor middle), and archive approach (sparse,
  // larger, softer) — reusing the same ball palette as sketch.js. x/y
  // are percentages of the corridor box; a broad central band (roughly
  // x 32-66) is intentionally kept clear so the corridor reads as an
  // open passage rather than a wall of circles.
  // depth is a fixed, deterministic tier ("far" | "middle" | "near") used
  // both by the corridor depth choreography (H2.3, scroll transform) and
  // by the H2.1R softness hierarchy (see the depth-keyed filter/blur
  // rules in style.css) — it is derived from each bubble's own existing
  // size (larger circles sit "nearer", move more on scroll, and stay
  // crisp) and carries no semantic/ARIA meaning. See
  // setupCorridorDepthChoreography().
  var TRANSITION_BUBBLES = [
    // stage 1 — crossing / bridge (hero boundary)
    { x: 22, y: -2, size: 40, opacity: 0.58, color: "rgb(255, 99, 71)", depth: "near" },
    { x: 78, y: 0, size: 44, opacity: 0.55, color: "rgb(0, 191, 255)", depth: "near" },
    { x: 30, y: 6, size: 34, opacity: 0.52, color: "rgb(255, 215, 0)", depth: "near" },
    { x: 70, y: 4, size: 36, opacity: 0.5, color: "rgb(34, 139, 34)", depth: "near" },
    { x: 12, y: 9, size: 30, opacity: 0.48, color: "rgb(255, 182, 193)", depth: "near" },
    { x: 86, y: 7, size: 32, opacity: 0.46, color: "rgb(160, 82, 45)", depth: "near" },
    { x: 6, y: 4, size: 46, opacity: 0.55, color: "rgb(255, 182, 193)", depth: "near" },
    { x: 14, y: 10, size: 30, opacity: 0.5, color: "rgb(255, 99, 71)", depth: "middle" },
    { x: 90, y: 6, size: 40, opacity: 0.5, color: "rgb(0, 191, 255)", depth: "near" },
    { x: 82, y: 14, size: 26, opacity: 0.45, color: "rgb(255, 215, 0)", depth: "middle" },
    { x: 4, y: 20, size: 24, opacity: 0.4, color: "rgb(34, 139, 34)", depth: "middle" },
    { x: 95, y: 22, size: 34, opacity: 0.45, color: "rgb(160, 82, 45)", depth: "middle" },
    { x: 20, y: 26, size: 20, opacity: 0.35, color: "rgb(210, 105, 30)", depth: "far" },
    { x: 76, y: 28, size: 22, opacity: 0.4, color: "rgb(255, 140, 0)", depth: "far" },
    { x: 10, y: 12, size: 18, opacity: 0.35, color: "rgb(165, 42, 42)", depth: "far" },
    { x: 88, y: 18, size: 16, opacity: 0.3, color: "rgb(139, 69, 19)", depth: "far" },

    // stage 2 — dissolving (corridor middle)
    { x: 8, y: 36, size: 30, opacity: 0.3, color: "rgb(255, 99, 71)", depth: "middle" },
    { x: 92, y: 40, size: 28, opacity: 0.3, color: "rgb(0, 191, 255)", depth: "middle" },
    { x: 16, y: 52, size: 22, opacity: 0.25, color: "rgb(34, 139, 34)", depth: "far" },
    { x: 84, y: 50, size: 18, opacity: 0.22, color: "rgb(255, 182, 193)", depth: "far" },
    { x: 6, y: 60, size: 24, opacity: 0.24, color: "rgb(160, 82, 45)", depth: "middle" },
    { x: 94, y: 62, size: 20, opacity: 0.22, color: "rgb(255, 140, 0)", depth: "far" },
    { x: 30, y: 46, size: 14, opacity: 0.2, color: "rgb(255, 215, 0)", depth: "far" },
    { x: 68, y: 58, size: 12, opacity: 0.18, color: "rgb(210, 105, 30)", depth: "far" },
    { x: 44, y: 56, size: 10, opacity: 0.16, color: "rgb(165, 42, 42)", depth: "far" },

    // stage 3 — archive approach
    // H2.1R.1: y raised on 3 of the 7 bubbles below (88→84, 92→91,
    // 96→95) — the smallest shift that keeps each one's bottom edge
    // (its own radius plus its full H2.3 max scroll translateY) from
    // overshooting the new, shorter clamp(420px, 58vh, 600px) corridor
    // by more than ~12px at the 420px floor. x/size/opacity/color/depth
    // are unchanged on every bubble; the other 4 already fit.
    // H2.1R.2: x moved 12→5 on the bubble below only — the Archive's
    // new overlapping top edge (see .floating-archive in style.css)
    // lands right around this bubble's own y:70, and x:12 sat inside
    // the left-aligned .archive-introduction text column (up to 38rem
    // wide from the container's left edge); x:5 keeps it in the outer
    // margin as peripheral atmosphere instead. y/size/opacity/color/
    // depth unchanged.
    { x: 5, y: 70, size: 54, opacity: 0.18, color: "rgb(0, 191, 255)", depth: "near" },
    { x: 88, y: 74, size: 60, opacity: 0.16, color: "rgb(255, 99, 71)", depth: "near" },
    { x: 24, y: 84, size: 38, opacity: 0.14, color: "rgb(34, 139, 34)", depth: "near" },
    { x: 76, y: 84, size: 44, opacity: 0.14, color: "rgb(255, 215, 0)", depth: "near" },
    { x: 50, y: 91, size: 26, opacity: 0.12, color: "rgb(160, 82, 45)", depth: "middle" },
    { x: 6, y: 94, size: 20, opacity: 0.12, color: "rgb(255, 140, 0)", depth: "far" },
    { x: 94, y: 95, size: 22, opacity: 0.1, color: "rgb(210, 105, 30)", depth: "far" }
  ];

  // Purely decorative — renders into an aria-hidden container between
  // the hero and the Floating Archive, no links, no text, no physics,
  // no per-frame animation loop. A failure here must never block the
  // archive or navigation renders above.
  function renderTransitionCorridor() {
    var root = document.getElementById("home-transition-bubbles");
    if (!root) {
      console.error("home.js: #home-transition-bubbles was not found in the document. Skipping transition corridor render.");
      return;
    }

    TRANSITION_BUBBLES.forEach(function (bubble) {
      var span = document.createElement("span");
      span.className = "home-transition-bubble";
      span.style.setProperty("--x", bubble.x + "%");
      span.style.setProperty("--y", bubble.y + "%");
      span.style.setProperty("--size", bubble.size + "px");
      span.style.setProperty("--opacity", bubble.opacity);
      span.style.setProperty("--color", bubble.color);
      span.setAttribute("data-depth", bubble.depth);
      root.appendChild(span);
    });
  }

  // Subtle scroll-linked depth for the 26 decorative corridor bubbles
  // (H2.3). Fully independent of setupProjectEcosystemReveal() below —
  // separate IntersectionObserver, separate concern (this never reveals
  // anything, it only adjusts three CSS custom properties on the
  // corridor root while it is near the viewport). Progressive
  // enhancement: without this running, the corridor is simply static
  // (see the --corridor-shift-* fallbacks in style.css).
  function setupCorridorDepthChoreography() {
    var corridor = document.querySelector(".home-transition-corridor");
    if (!corridor) {
      return;
    }

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (window.innerWidth <= 767) {
      return;
    }

    if (typeof IntersectionObserver !== "function" || typeof window.requestAnimationFrame !== "function") {
      return;
    }

    var framePending = false;
    var pendingFrameId = null;
    var scrollActive = false;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function updateCorridorState() {
      var rect = corridor.getBoundingClientRect();
      var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      var progress = clamp((viewportHeight - rect.top) / (viewportHeight + rect.height), 0, 1);

      // Same architecture serves tablet and desktop; only the maximum
      // travel per tier is reduced, checked live so a resize between
      // tiers takes effect on the next update without re-initializing.
      var isTablet = window.innerWidth <= 1023;
      var farMax = isTablet ? 8 : 10;
      var middleMax = isTablet ? 15 : 20;
      var nearMax = isTablet ? 25 : 34;

      corridor.style.setProperty("--corridor-shift-far", (progress * farMax).toFixed(2) + "px");
      corridor.style.setProperty("--corridor-shift-middle", (progress * middleMax).toFixed(2) + "px");
      corridor.style.setProperty("--corridor-shift-near", (progress * nearMax).toFixed(2) + "px");
    }

    function requestUpdate() {
      if (framePending) {
        return;
      }
      framePending = true;
      pendingFrameId = window.requestAnimationFrame(function () {
        framePending = false;
        pendingFrameId = null;
        updateCorridorState();
      });
    }

    function activateScroll() {
      if (scrollActive) {
        return;
      }
      scrollActive = true;
      window.addEventListener("scroll", requestUpdate, { passive: true });
      requestUpdate();
    }

    function deactivateScroll() {
      if (!scrollActive) {
        return;
      }
      scrollActive = false;
      window.removeEventListener("scroll", requestUpdate);
      if (framePending && pendingFrameId !== null && window.cancelAnimationFrame) {
        window.cancelAnimationFrame(pendingFrameId);
        framePending = false;
        pendingFrameId = null;
      }
    }

    // Calculated once, before the observer exists, so a direct
    // #floating-archive link, a reload while already scrolled, or a
    // restored scroll position all land on the correct depth immediately
    // rather than flashing to 0px and waiting for the next scroll event.
    updateCorridorState();

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          activateScroll();
        } else {
          deactivateScroll();
        }
      });
    }, {
      threshold: 0,
      rootMargin: "35% 0px 35% 0px"
    });

    observer.observe(corridor);

    window.addEventListener("resize", function () {
      if (window.innerWidth <= 767) {
        deactivateScroll();
        return;
      }
      requestUpdate();
    }, { passive: true });
  }

  // Progressive enhancement only: the archive is fully visible and usable
  // without this. It opts into a one-time reveal (introduction, then the
  // six project entries in reading order) only once all entries exist,
  // reduced motion is not requested, and IntersectionObserver exists.
  // Entrance transforms live on .project-archive-item (the <li> wrapper),
  // never on .project-bubble itself, since the bubble already owns its
  // own hover/focus transform (see style.css) and a second transform on
  // the same element would overwrite rather than compose with it.
  function setupProjectEcosystemReveal() {
    var archive = document.getElementById("floating-archive");
    var items = archive ? archive.querySelectorAll(".project-archive-item") : null;

    if (!archive || !items || items.length === 0) {
      return;
    }

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (typeof IntersectionObserver !== "function") {
      return;
    }

    var observeTarget = archive.querySelector(".archive-introduction") || archive;
    var revealed = false;
    var observer = null;

    function reveal() {
      if (revealed) {
        return;
      }
      revealed = true;
      archive.classList.add("is-project-ecosystem-visible");
      if (observer) {
        observer.disconnect();
      }
      archive.removeEventListener("focusin", reveal);
    }

    archive.classList.add("is-reveal-ready");
    archive.addEventListener("focusin", reveal);

    // Direct #floating-archive navigation (link click, reload, back/
    // forward) must not land on six invisible bubbles.
    if (window.location.hash === "#floating-archive") {
      reveal();
      return;
    }

    // Already-in-view at load (e.g. a tall/short viewport landing mid-
    // page) gets revealed immediately rather than waiting on a scroll
    // that may never come.
    var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    if (observeTarget.getBoundingClientRect().top < viewportHeight) {
      reveal();
      return;
    }

    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          reveal();
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: "0px 0px -10% 0px"
    });

    observer.observe(observeTarget);
  }

  function renderHomepage() {
    renderPrimaryNavigation();
    renderArchive();
    renderSiteNavigation();
    renderTransitionCorridor();
    setupCorridorDepthChoreography();
    setupProjectEcosystemReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderHomepage);
  } else {
    renderHomepage();
  }
})();
