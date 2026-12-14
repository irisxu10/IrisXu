// Portfolio session notice ("portfolio update in progress").
//
// This file used to be a password gate. It is now only a notice: the site is
// public, there is no password, form or validation. The filename is kept so
// the <script src="…site-lock.js"> line in every page's <head> stays as is.
//
// Behaviour: once per browser session, the page is shown behind a frosted
// layer with a short note and a single "Enter portfolio" button. Pressing it
// (click, Enter or Space) removes the layer and records the dismissal in
// sessionStorage, so the notice does not appear again on any page of the
// portfolio for the rest of that session. A new session shows it again. If
// sessionStorage is unavailable, the notice simply shows on each page load.
//
// Does not touch the homepage canvas, physics, balls or IRIS: it only adds
// one overlay element on top of the page and removes it again.
//
// To turn the notice off: set SITE_NOTICE_ENABLED to false (or remove the
// <script src="…site-lock.js"> lines from the pages).

(function () {
  var SITE_NOTICE_ENABLED = true;
  var STORAGE_KEY = "iris-portfolio-notice-seen";
  var OLD_STORAGE_KEY = "iris-site-access"; // left by the retired password gate

  if (!SITE_NOTICE_ENABLED) return;

  function seen() {
    try { return window.sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (err) { return false; }
  }

  function remember() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
      window.sessionStorage.removeItem(OLD_STORAGE_KEY);
    } catch (err) { /* storage blocked: dismissed for this page view only */ }
  }

  if (seen()) return;

  var root = document.documentElement;
  root.classList.add("site-notice-open");

  var style = document.createElement("style");
  style.textContent = [
    "html.site-notice-open:not(.site-notice-ready) body { opacity: 0; }",
    "html.site-notice-open, html.site-notice-open body { overflow: hidden !important; }",
    "#site-notice { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center;",
    "  padding: max(20px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));",
    "  background: rgba(252, 250, 247, 0.18); -webkit-backdrop-filter: blur(28px) saturate(1.05); backdrop-filter: blur(28px) saturate(1.05);",
    "  font-family: \"Helvetica Neue\", Helvetica, Arial, sans-serif; color: #2b2a28; -webkit-font-smoothing: antialiased; }",
    "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { #site-notice { background: rgba(247, 245, 241, 0.96); } }",
    "#site-notice .site-notice-panel { box-sizing: border-box; width: min(448px, 100%); padding: 40px 40px 36px; text-align: left;",
    "  background: rgba(255, 255, 255, 0.58); border: 1px solid rgba(255, 255, 255, 0.55); border-radius: 24px;",
    "  -webkit-backdrop-filter: blur(28px) saturate(1.05); backdrop-filter: blur(28px) saturate(1.05);",
    "  box-shadow: 0 1px 2px rgba(30, 28, 25, 0.04), 0 24px 64px rgba(30, 28, 25, 0.10);",
    "  animation: site-notice-in 300ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }",
    "@keyframes site-notice-in { from { opacity: 0; transform: translateY(4px) scale(0.99); } to { opacity: 1; transform: none; } }",
    "#site-notice .site-notice-name { margin: 0 0 22px; font-size: 13px; font-weight: 500; letter-spacing: 0.02em; color: rgba(43, 42, 40, 0.62); }",
    "#site-notice h1 { margin: 0 0 13px; font-size: 30px; line-height: 1.15; font-weight: 500; letter-spacing: -0.015em; color: #232220; text-wrap: balance; }",
    "#site-notice .site-notice-body { margin: 0 0 28px; font-size: 15.5px; line-height: 1.5; color: rgba(43, 42, 40, 0.82); text-wrap: pretty; }",
    "#site-notice button { box-sizing: border-box; height: 46px; margin: 0; padding: 0 22px; font: inherit; font-size: 15px; font-weight: 500; color: #fff; cursor: pointer;",
    "  background: #262523; border: 0; border-radius: 13px; -webkit-appearance: none; appearance: none; transition: background-color 160ms ease, transform 160ms ease; }",
    "#site-notice button:hover { background: #3a3936; }",
    "#site-notice button:active { transform: scale(0.98); }",
    "#site-notice button:focus { outline: none; }",
    "#site-notice button:focus-visible { outline: 2px solid #262523; outline-offset: 3px; }",
    "@media (max-width: 480px) {",
    "  #site-notice .site-notice-panel { padding: 32px 24px 24px; border-radius: 22px; }",
    "  #site-notice h1 { font-size: 26px; }",
    "  #site-notice button { width: 100%; }",
    "}",
    "@media (prefers-reduced-motion: reduce) { #site-notice .site-notice-panel { animation: none; } #site-notice * { transition: none !important; } }"
  ].join("\n");
  document.head.appendChild(style);

  // Elements this notice made inert, and whether each already had aria-hidden,
  // so dismissal restores exactly what was there before.
  var hidden = [];

  function setPageInert() {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el.id === "site-notice" || el.tagName === "SCRIPT" || el.hasAttribute("inert")) return;
      hidden.push({ el: el, aria: el.getAttribute("aria-hidden") });
      el.setAttribute("inert", "");
      el.setAttribute("aria-hidden", "true");
    });
  }

  function restorePage() {
    hidden.forEach(function (item) {
      item.el.removeAttribute("inert");
      if (item.aria === null) item.el.removeAttribute("aria-hidden");
      else item.el.setAttribute("aria-hidden", item.aria);
    });
    hidden = [];
  }

  function buildOverlay() {
    var overlay = document.createElement("div");
    overlay.id = "site-notice";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "site-notice-title");
    overlay.setAttribute("aria-describedby", "site-notice-body");
    overlay.innerHTML =
      '<div class="site-notice-panel">' +
        '<p class="site-notice-name">Iris Xiaomeng Xu</p>' +
        '<h1 id="site-notice-title">Portfolio update in progress</h1>' +
        '<p id="site-notice-body" class="site-notice-body">This portfolio is being refined as new work and project documentation are added. Some pages, interactions and details may continue to change.</p>' +
        '<button type="button">Enter portfolio</button>' +
      '</div>';

    var button = overlay.querySelector("button");

    function enter() {
      remember();
      document.removeEventListener("keydown", onKey, true);
      restorePage();
      overlay.remove();
      style.remove();
      root.classList.remove("site-notice-open", "site-notice-ready");
    }

    // Enter / Return confirms even if focus has drifted off the button.
    // Space is handled natively by the focused button.
    function onKey(event) {
      if (event.key === "Enter" && event.target !== button) {
        event.preventDefault();
        enter();
      }
    }

    button.addEventListener("click", enter);
    document.addEventListener("keydown", onKey, true);

    document.body.appendChild(overlay);
    setPageInert();
    root.classList.add("site-notice-ready");
    button.focus({ preventScroll: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildOverlay);
  } else {
    buildOverlay();
  }
})();
