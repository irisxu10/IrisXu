/* Night Campsite — the case-study page.
 * Mounts the 2026 experience at the top, then draws the page's figures with
 * the experience's own code (core.js, keepsakes.js): the field seen from
 * above, live; the keepsakes on their cloth; the materials at three levels
 * of light; and the fire's strength over five minutes.
 */
(function () {
  "use strict";
  var C = window.NC_CORE, K = window.NC_KEEPSAKES;
  if (!C || !K) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var STORE = "nightCampsite.2026";

  var stage = document.getElementById("nc-camp");
  var camp = stage && window.NightCampsite ? window.NightCampsite.mount(stage, { mode: "embed" }) : null;

  function fit(cv, w, h) {
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    var c = cv.getContext("2d"); c.setTransform(DPR, 0, 0, DPR, 0, 0); return c;
  }
  function material(m) { return { metal: "Metal", paper: "Paper", fabric: "Fabric", organic: "Organic", stone: "Stone and wood" }[m]; }

  // -------------------------------------------------------------- ledger
  var ledger = document.getElementById("nc-ledger");
  if (ledger) K.forEach(function (k) {
    var li = document.createElement("li");
    li.innerHTML = "<b></b><i lang=\"zh\"></i><span></span>";
    li.querySelector("b").textContent = k.en;
    li.querySelector("i").textContent = k.zh;
    li.querySelector("span").textContent = k.desc + " · " + material(k.material).toLowerCase();
    ledger.appendChild(li);
  });

  // -------------------------------------------- the keepsakes on their cloth
  function drawSpread() {
    var cv = document.getElementById("nc-spread"); if (!cv) return;
    var w = cv.clientWidth || 720, h = w * 0.64, c = fit(cv, w, h);
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#2A2E4A"); g.addColorStop(1, "#1B1E33");
    c.fillStyle = g; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 14); c.fill();
    c.setLineDash([5, 5]); c.strokeStyle = "rgba(214,190,150,0.3)"; c.lineWidth = 1;
    c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 9); c.stroke(); c.setLineDash([]);
    var r = C.rng(17), rows = [6, 6, 5], i = 0, s = Math.min(w / 7.2, h / 3.8);
    rows.forEach(function (n, row) {
      for (var j = 0; j < n; j++, i++) {
        var item = K[i], x = w * ((j + 0.5 + (row === 2 ? 0.5 : 0) + (row === 1 ? 0.25 : 0)) / (rows[0] + 0.5)) + (r() - 0.5) * s * 0.2;
        var y = h * (0.3 + row * 0.29) + (r() - 0.5) * s * 0.12, a = (r() - 0.5) * 0.4;
        c.save(); c.translate(x, y); c.rotate(a);
        c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.ellipse(0, 0, s * item.w * 0.42, s * 0.07, 0, 0, 7); c.fill();
        C.drawKeepsake(c, item, 0, 0, s * 0.92, DPR, 0.95, 0.4, -Math.PI * 0.6, 0.6, 1);
        c.restore();
      }
    });
  }

  // ------------------------------------------- materials at three light levels
  function drawMaterials() {
    var host = document.getElementById("nc-materials"); if (!host) return;
    var pick = [["metal", "camera"], ["paper", "postcard"], ["fabric", "teddy"], ["organic", "maple"], ["stone", "stone"]];
    var levels = [["Moonlight", 0], ["Edge of the light", 0.3], ["Full firelight", 1]];
    if (!host.firstChild) {
      host.appendChild(document.createElement("span"));
      pick.forEach(function (p) {
        var item = K.filter(function (k) { return k.id === p[1]; })[0];
        var h = document.createElement("span"); h.className = "h";
        h.innerHTML = material(p[0]) + "<b></b>"; h.querySelector("b").textContent = item.en;
        host.appendChild(h);
      });
      levels.forEach(function (L) {
        var r = document.createElement("span"); r.className = "r"; r.textContent = L[0]; host.appendChild(r);
        pick.forEach(function () { var cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); host.appendChild(cv); });
      });
    }
    var cvs = host.querySelectorAll("canvas"), n = 0;
    levels.forEach(function (L) {
      pick.forEach(function (p) {
        var cv = cvs[n++], w = cv.clientWidth || 120, h = w * 0.75, c = fit(cv, w, h);
        var item = K.filter(function (k) { return k.id === p[1]; })[0], light = L[1];
        var bg = c.createRadialGradient(w * 0.1, h * 0.9, 0, w * 0.1, h * 0.9, w * 1.1);
        bg.addColorStop(0, "rgba(120,70,40," + (0.55 * light) + ")"); bg.addColorStop(1, "rgba(18,21,42,0)");
        c.fillStyle = "#12152A"; c.fillRect(0, 0, w, h); c.fillStyle = bg; c.fillRect(0, 0, w, h);
        var s = Math.min(w * 0.62, h * 0.72), x = w / 2, y = h * 0.78 + s * 0.04;
        if (light > 0) {
          c.save(); c.translate(x, y); c.rotate(-0.6); c.scale(1, 0.3);
          var sg = c.createRadialGradient(s * 0.5, 0, 0, s * 0.5, 0, s * 0.7);
          sg.addColorStop(0, "rgba(0,0,0," + (0.55 * light) + ")"); sg.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = sg; c.beginPath(); c.arc(s * 0.5, 0, s * 0.7, 0, 7); c.fill(); c.restore();
        }
        C.drawKeepsake(c, item, x, y, s, DPR, light, light, Math.PI * 0.82, 1, 1);
      });
    });
  }

  // ------------------------------------------------ the field from above
  var plan = document.getElementById("nc-plan"), read = document.getElementById("nc-plan-read");
  var probe = null, names = {};
  K.forEach(function (k) { names[k.id] = k.en; });
  function placed() { try { var s = JSON.parse(sessionStorage.getItem(STORE) || "null"); return (s && s.placed) || []; } catch (e) { return []; } }
  var t0 = performance.now(), planOn = false, planRaf = 0;
  function strengthNow() {
    // the live fire once you are outside; until then, the same rule at full build
    if (camp && camp.phase && camp.phase() === "camp") return camp.strength();
    return C.fireIntensity((performance.now() - t0) / 1000);
  }
  function drawPlan() {
    planRaf = 0;
    if (!plan) return;
    var w = plan.clientWidth || 560, c = fit(plan, w, w), cx = w / 2, cy = w / 2, R = w * 0.3; // R: one clearing-width unit
    var s = strengthNow(), reach = 0.72 + 0.34 * s, light = function (d) { var r = d / reach; if (r <= 0.14) return Math.min(1, s); var t = Math.min(1, Math.max(0, (r - 0.14) / 0.86)); return Math.pow(1 - t * t * (3 - 2 * t), 1.25) * Math.min(1, s); };
    c.fillStyle = "#0C1022"; c.beginPath(); c.arc(cx, cy, w * 0.49, 0, 7); c.fill();
    var g = c.createRadialGradient(cx, cy, 0, cx, cy, R * reach);
    for (var k = 0; k <= 10; k++) g.addColorStop(k / 10, "rgba(255,150,70," + (0.85 * light(reach * k / 10)) + ")");
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * reach, 0, 7); c.fill();
    c.strokeStyle = "rgba(242,233,220,0.35)"; c.setLineDash([3, 5]); c.lineWidth = 1;
    c.beginPath(); c.arc(cx, cy, R * reach, 0, 7); c.stroke();
    c.beginPath(); c.arc(cx, cy, R * reach * 0.14, 0, 7); c.stroke(); c.setLineDash([]);
    c.font = "500 10.5px Helvetica Neue, Helvetica, Arial, sans-serif"; c.textAlign = "center"; c.fillStyle = "rgba(242,233,220,0.6)";
    c.fillText("edge of the light", cx, cy - R * reach - 8);
    c.fillText("towards you", cx, w - 10);
    c.fillStyle = "#FFE0A8"; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
    var list = placed();
    list.forEach(function (p) {
      var x = cx + p.u * R, y = cy + p.v * R, d = Math.sqrt(p.u * p.u + p.v * p.v), l = light(d);
      if (x < 6 || x > w - 6 || y < 6 || y > w - 6) return;
      c.fillStyle = "rgba(" + Math.round(150 + 105 * l) + "," + Math.round(160 + 50 * l) + "," + Math.round(220 - 120 * l) + ",1)";
      c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill();
      c.fillStyle = "rgba(242,233,220," + (0.55 + 0.4 * l) + ")"; c.textAlign = x > cx ? "left" : "right";
      c.font = "400 11.5px Helvetica Neue, Helvetica, Arial, sans-serif";
      c.fillText(names[p.id] + "  " + Math.round(l * 100) + "%", x + (x > cx ? 9 : -9), y + 4);
    });
    if (!list.length) { c.textAlign = "center"; c.fillStyle = "rgba(242,233,220,0.55)"; c.font = "400 12px Helvetica Neue, Helvetica, Arial, sans-serif"; c.fillText("Set keepsakes down above; they appear here.", cx, cy + R * reach + 24); }
    if (probe) {
      var du = (probe.x - cx) / R, dv = (probe.y - cy) / R, pl = light(Math.sqrt(du * du + dv * dv));
      c.strokeStyle = "rgba(255,180,90,0.9)"; c.lineWidth = 1.2; c.beginPath(); c.arc(probe.x, probe.y, 9, 0, 7); c.stroke();
      if (read) read.textContent = "Light here: " + Math.round(pl * 100) + "% (fire at " + Math.round(Math.min(1, s) * 100) + "% strength)";
    }
    if (planOn && !reduce) planRaf = requestAnimationFrame(drawPlan);
  }
  if (plan) {
    plan.addEventListener("pointermove", function (e) { var r = plan.getBoundingClientRect(); probe = { x: e.clientX - r.left, y: e.clientY - r.top }; if (reduce) drawPlan(); });
    plan.addEventListener("pointerleave", function () { probe = null; if (read) read.textContent = ""; if (reduce) drawPlan(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      planOn = es[0].isIntersecting;
      if (planOn && !planRaf) drawPlan();
    }).observe(plan);
    else drawPlan();
    if (reduce) setInterval(function () { if (planOn) drawPlan(); }, 1500);
  }

  // ------------------------------------------------ five minutes of the fire
  function drawPlot() {
    var cv = document.getElementById("nc-plot"); if (!cv) return;
    var w = cv.clientWidth || 800, h = cv.clientHeight || 180, c = fit(cv, w, h);
    var secs = 300, n = Math.min(1500, Math.round(w * 1.5)), lo = 0.2, hi = 1.2, flares = 0;
    var y = function (v) { return h - 8 - (v - lo) / (hi - lo) * (h - 16); };
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var t = secs * i / n, build = 0.35 + 0.65 * C.smooth(0, 18, t), v = C.fireIntensity(t) * build;
      var burst = C.p5noise(t * 1.08 * 0.15) > 0.85;
      if (burst) { flares++; c.fillStyle = "rgba(255,170,80,0.3)"; c.fillRect(w * i / n - 1, 0, Math.max(2, w / n + 1), h); }
      pts.push([w * i / n, y(v)]);
    }
    c.strokeStyle = "rgba(242,233,220,0.18)"; c.lineWidth = 1; c.setLineDash([2, 4]);
    c.beginPath(); c.moveTo(0, y(1)); c.lineTo(w, y(1)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#FFB45A"; c.lineWidth = 1.5; c.beginPath();
    pts.forEach(function (p, k) { if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke();
    c.fillStyle = "rgba(242,233,220,0.55)"; c.font = "400 11px Helvetica Neue, Helvetica, Arial, sans-serif";
    c.textAlign = "left"; c.fillText("0", 2, h - 12); c.textAlign = "right"; c.fillText("5 min", w - 2, h - 12);
    var fl = document.getElementById("nc-plot-flares"); if (fl) fl.hidden = !flares;
  }

  function all() { drawSpread(); drawMaterials(); drawPlot(); if (plan && !planRaf) drawPlan(); }
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(all, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(all); else all();
  all();
})();
