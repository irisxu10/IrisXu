// Temporary site lock ("site under renovation").
//
// Loaded in the <head> of every portfolio page. Covers the page with a
// frosted-glass layer and a password prompt until the visitor enters the
// access password. This is a courtesy lock, not security: the site is a
// static GitHub Pages site and its files stay publicly reachable.
//
// To turn the lock off: set SITE_LOCK_ENABLED to false (or remove the
// <script src="…site-lock.js"> lines from the pages).
// To change the password: replace SITE_LOCK_HASH with the SHA-256 hex of
// SITE_LOCK_SALT + password, e.g.
//   printf '%s' 'iris-site-lock-v1:NEWPASSWORD' | shasum -a 256
// Changing the hash also logs out everyone who unlocked before.
//
// Access lasts for one visit only. The unlock is kept in sessionStorage (this
// tab only, gone when the tab closes) and is honoured only when the page was
// reached from inside the portfolio, by reload, or by back/forward. Arriving
// from anywhere else (a new tab, a bookmark, a typed or pasted URL, an
// external link) starts a new visit and asks for the access code again.
//
// Does not touch the homepage canvas, physics, balls or IRIS: it only adds
// one overlay element on top of the page.

(function () {
  var SITE_LOCK_ENABLED = true;
  var SITE_LOCK_SALT = "iris-site-lock-v1:";
  var SITE_LOCK_HASH = "d45b7d584ffae2c4ca7cc6a143d43630205fd53c356c9c97b2330c0f785990c1";
  var STORAGE_KEY = "iris-site-access";

  if (!SITE_LOCK_ENABLED) return;

  var root = document.documentElement;

  // Folder that holds site-lock.js, e.g. "/IrisXu/iris_workz/". Pages under it
  // count as "inside the portfolio" for carrying an unlock between pages.
  var scriptEl = document.currentScript;
  var siteRoot = scriptEl ? new URL(".", scriptEl.src).href : new URL(".", window.location.href).href;

  function navigationType() {
    var entries = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation") : [];
    return entries.length ? entries[0].type : "navigate";
  }

  function isSameVisit() {
    var type = navigationType();
    if (type === "reload" || type === "back_forward") return true;
    return document.referrer.indexOf(siteRoot) === 0;
  }

  function isUnlocked() {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) !== SITE_LOCK_HASH) return false;
      if (isSameVisit()) return true;
      window.sessionStorage.removeItem(STORAGE_KEY);
      return false;
    } catch (err) {
      return false;
    }
  }

  if (isUnlocked()) return;

  root.classList.add("site-locked");

  var style = document.createElement("style");
  style.textContent = [
    "html.site-locked:not(.site-lock-ready) body { opacity: 0; }",
    "html.site-locked, html.site-locked body { overflow: hidden !important; }",
    "#site-lock { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center;",
    "  padding: max(20px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));",
    "  background: rgba(252, 250, 247, 0.18); -webkit-backdrop-filter: blur(28px) saturate(1.05); backdrop-filter: blur(28px) saturate(1.05);",
    "  font-family: \"Helvetica Neue\", Helvetica, Arial, sans-serif; color: #2b2a28; -webkit-font-smoothing: antialiased; }",
    "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { #site-lock { background: rgba(247, 245, 241, 0.96); } }",
    "#site-lock .site-lock-panel { box-sizing: border-box; width: min(448px, 100%); padding: 40px 40px 24px; text-align: left;",
    "  background: rgba(255, 255, 255, 0.58); border: 1px solid rgba(255, 255, 255, 0.55); border-radius: 24px;",
    "  -webkit-backdrop-filter: blur(28px) saturate(1.05); backdrop-filter: blur(28px) saturate(1.05);",
    "  box-shadow: 0 1px 2px rgba(30, 28, 25, 0.04), 0 24px 64px rgba(30, 28, 25, 0.10);",
    "  animation: site-lock-in 300ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }",
    "@keyframes site-lock-in { from { opacity: 0; transform: translateY(4px) scale(0.99); } to { opacity: 1; transform: none; } }",
    "#site-lock .site-lock-name { margin: 0 0 22px; font-size: 13px; font-weight: 500; letter-spacing: 0.02em; color: rgba(43, 42, 40, 0.62); }",
    "#site-lock h1 { margin: 0 0 13px; font-size: 30px; line-height: 1.15; font-weight: 500; letter-spacing: -0.015em; color: #232220; text-wrap: balance; }",
    "#site-lock .site-lock-body { margin: 0 0 9px; font-size: 15.5px; line-height: 1.5; color: rgba(43, 42, 40, 0.82); text-wrap: pretty; }",
    "#site-lock .site-lock-hint { margin: 0 0 26px; font-size: 14px; line-height: 1.5; color: rgba(43, 42, 40, 0.58); text-wrap: pretty; }",
    "#site-lock .site-lock-row { display: flex; gap: 10px; }",
    "#site-lock input { box-sizing: border-box; flex: 1; min-width: 0; height: 46px; margin: 0; padding: 0 15px; font: inherit; font-size: 16px; color: #232220;",
    "  background: rgba(255, 255, 255, 0.66); border: 1px solid rgba(0, 0, 0, 0.1); border-radius: 13px; box-shadow: none; outline: none;",
    "  -webkit-appearance: none; appearance: none; transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease; }",
    "#site-lock input::placeholder { color: rgba(43, 42, 40, 0.4); }",
    "#site-lock input:focus { background: rgba(255, 255, 255, 0.82); border-color: rgba(0, 0, 0, 0.32); box-shadow: 0 0 0 3px rgba(35, 34, 32, 0.08); }",
    "#site-lock button { box-sizing: border-box; flex: 0 0 92px; height: 46px; margin: 0; padding: 0 18px; font: inherit; font-size: 15px; font-weight: 500; color: #fff; cursor: pointer;",
    "  background: #262523; border: 0; border-radius: 13px; -webkit-appearance: none; appearance: none; transition: background-color 160ms ease, transform 160ms ease; }",
    "#site-lock button:hover { background: #3a3936; }",
    "#site-lock button:active { transform: scale(0.98); }",
    "#site-lock button:focus-visible { outline: 2px solid #262523; outline-offset: 2px; }",
    "#site-lock .site-lock-error { min-height: 1.45em; margin: 10px 0 0; font-size: 13.5px; line-height: 1.45; color: #9a4a3c; opacity: 0; transition: opacity 180ms ease; }",
    "#site-lock .site-lock-error.is-visible { opacity: 1; }",
    "@media (max-width: 480px) {",
    "  #site-lock .site-lock-panel { padding: 32px 24px 16px; border-radius: 22px; }",
    "  #site-lock h1 { font-size: 26px; }",
    "  #site-lock .site-lock-row { flex-direction: column; }",
    "  #site-lock input, #site-lock button { flex: 0 0 auto; width: 100%; }",
    "}",
    "@media (prefers-reduced-motion: reduce) { #site-lock .site-lock-panel { animation: none; } #site-lock * { transition: none !important; } }"
  ].join("\n");
  document.head.appendChild(style);

  async function sha256Hex(text) {
    var bytes = new TextEncoder().encode(text);
    var digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.prototype.map.call(new Uint8Array(digest), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  function setPageInert(value) {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el.id === "site-lock" || el.tagName === "SCRIPT") return;
      if (value) {
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
      } else {
        el.removeAttribute("inert");
        el.removeAttribute("aria-hidden");
      }
    });
  }

  function buildOverlay() {
    var overlay = document.createElement("div");
    overlay.id = "site-lock";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "site-lock-title");
    overlay.innerHTML =
      '<form class="site-lock-panel" novalidate>' +
        '<p class="site-lock-name">Iris Xiaomeng Xu</p>' +
        '<h1 id="site-lock-title">Portfolio update in progress</h1>' +
        '<p class="site-lock-body">I\u2019m currently updating my portfolio with recent work.</p>' +
        '<p id="site-lock-hint" class="site-lock-hint">Enter the access code provided by Iris to continue.</p>' +
        '<div class="site-lock-row">' +
          '<input id="site-lock-input" type="password" placeholder="Access code" aria-label="Access code" autocomplete="current-password" required aria-describedby="site-lock-hint site-lock-error">' +
          '<button type="submit">Enter</button>' +
        '</div>' +
        '<p id="site-lock-error" class="site-lock-error" role="alert"></p>' +
      '</form>';

    var form = overlay.querySelector("form");
    var input = overlay.querySelector("input");
    var error = overlay.querySelector(".site-lock-error");

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      error.textContent = "";
      error.classList.remove("is-visible");
      if (!window.crypto || !window.crypto.subtle) {
        error.textContent = "This browser cannot verify the access code.";
        error.classList.add("is-visible");
        return;
      }
      var hash = await sha256Hex(SITE_LOCK_SALT + input.value);
      if (hash === SITE_LOCK_HASH) {
        try { window.sessionStorage.setItem(STORAGE_KEY, hash); } catch (err) { /* storage blocked: unlock for this page view only */ }
        setPageInert(false);
        overlay.remove();
        root.classList.remove("site-locked", "site-lock-ready");
      } else {
        error.textContent = "Incorrect access code.";
        error.classList.add("is-visible");
        input.select();
      }
    });

    document.body.appendChild(overlay);
    setPageInert(true);
    root.classList.add("site-lock-ready");
    input.focus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildOverlay);
  } else {
    buildOverlay();
  }
})();
