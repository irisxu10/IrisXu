/* The Mountain Is You — page behaviour.
   One interaction model, used on two paintings:
     SCROLL  = distance (whole painting → surface), inside a short sticky section
     POINTER = light direction (touch: the finger's position while scrolling or dragging)
   Rendering: one WebGL fragment shader over the corrected photograph, an
   image-derived normal map and (for the white/gold work) a metallic mask.
   No libraries. Without WebGL, or with reduced motion, the static figures
   already in the HTML stay visible instead. */
(function () {
  "use strict";
  var root = document.querySelector(".tm");
  if (!root) return;
  var ASSET = "../assets/projects/the-mountain-is-you/";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = Math.min(screen.width, screen.height) < 820;

  /* ---------------------------------------------------------------- shader */
  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform sampler2D WC,WN,MC,MN,MM;",
    "uniform vec2 F;uniform vec3 CAM;uniform float A,MIX,K,MET,HASM;uniform vec4 R;uniform vec3 L,BG;",
    "vec3 lit(vec3 base,vec3 n,float m,vec3 l){",
    "  float d=dot(n,l);float shade=1.+K*(d-l.z);",
    "  vec3 h=normalize(l+vec3(0.,0.,1.));float nh=max(dot(n,h),0.);",
    "  float spec=pow(nh,80.)*1.1+pow(nh,16.)*.12;",
    "  vec3 c=base*shade*mix(1.,mix(.86,1.04,pow(nh,6.)),m*MET);",
    "  return c+vec3(1.,.83,.52)*spec*m*MET*.5;}",
    "void main(){",
    "  vec2 f=vec2(gl_FragCoord.x,F.y-gl_FragCoord.y);",
    "  vec2 p=CAM.xy+(f-F*.5)/CAM.z;",               /* painting units: x 0..1, y 0..1/A */
    "  vec2 uv=vec2(p.x,p.y*A);",
    "  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){gl_FragColor=vec4(BG,1.);return;}",
    "  vec3 l=normalize(L);",
    "  vec3 n=normalize(texture2D(WN,uv).xyz*2.-1.);",
    "  float m=texture2D(MM,uv).r*MET;",
    "  vec3 c=lit(texture2D(WC,uv).rgb,n,m,l);",
    "  if(HASM>.5&&MIX>0.){",
    "    vec2 q=(uv-R.xy)/R.zw;",
    "    if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){",
    "      float e=smoothstep(0.,.04,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));",
    "      vec3 mn=normalize(texture2D(MN,q).xyz*2.-1.);",
    "      c=mix(c,lit(texture2D(MC,q).rgb,mn,0.,l),MIX*e);}}",
    "  gl_FragColor=vec4(c,1.);}"
  ].join("\n");

  function loadImage(src) {
    return new Promise(function (res, rej) { var i = new Image(); i.decoding = "async"; i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
  }

  function Stage(el, cfg) {
    this.el = el; this.cfg = cfg; this.section = el.closest("[data-tm-scroll]") || el;
    this.canvas = el.querySelector("canvas");
    this.labels = Array.prototype.slice.call(el.querySelectorAll("[data-tm-stop]"));
    this.progress = 0; this.light = [-0.7, 0.7]; this.target = [-0.7, 0.7]; this.user = false;
    this.ready = false; this.raf = 0;
  }
  Stage.prototype.init = function () {
    var gl = this.canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!gl) return Promise.reject(new Error("no webgl"));
    this.gl = gl;
    var max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    this.pr = pr;
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; var self = this;
    ["WC", "WN", "MC", "MN", "MM", "F", "CAM", "A", "MIX", "K", "MET", "HASM", "R", "L", "BG"].forEach(function (n) { self.u[n] = gl.getUniformLocation(pr, n); });
    var c = this.cfg, suf = small ? "-m" : "";
    var list = [["WC", 0, c.whole + suf + ".jpg"], ["WN", 1, c.wholeNormal + suf + ".jpg"]];
    if (c.macro) list.push(["MC", 2, c.macro + suf + ".jpg"], ["MN", 3, c.macroNormal + suf + ".jpg"]);
    if (c.metal) list.push(["MM", 4, c.metal + suf + ".jpg"]);
    this.blank([2, 3, 4]);
    return Promise.all(list.map(function (t) { return loadImage(ASSET + "interactive/" + t[2]).then(function (img) { return [t, img]; }); }))
      .then(function (r) {
        r.forEach(function (x) {
          var t = x[0], img = x[1];
          if (img.width > max) throw new Error("texture too large");
          self.tex(t[1], img);
          if (t[0] === "WC") self.texW = img.width;
          if (t[0] === "MC") self.macroW = img.width;
        });
        ["WC", "WN", "MC", "MN", "MM"].forEach(function (n, i) { gl.uniform1i(self.u[n], i); });
        gl.uniform1f(self.u.A, c.aspect); gl.uniform1f(self.u.K, c.relief); gl.uniform1f(self.u.MET, c.metal ? 1 : 0);
        gl.uniform1f(self.u.HASM, c.macro ? 1 : 0); gl.uniform3fv(self.u.BG, c.bg);
        if (c.macro) gl.uniform4f(self.u.R, c.rect.x, c.rect.y, c.rect.w, c.rect.h);
        self.ready = true; self.resize();
      });
  };
  Stage.prototype.blank = function (units) {
    var gl = this.gl;
    units.forEach(function (i) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0])); });
  };
  Stage.prototype.tex = function (unit, img) {
    var gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  };
  Stage.prototype.resize = function () {
    if (!this.ready) return;
    var r = this.canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = d; this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height); this.draw();
  };
  /* camera for a progress value 0..1 across the stops */
  Stage.prototype.camera = function (t) {
    var stops = this.cfg.stops, n = stops.length - 1, W = this.canvas.width, H = this.canvas.height;
    var fitW = Math.max(1, (W / H) / this.cfg.aspect) * this.cfg.fit;          /* whole painting with margin */
    var v = Math.max(0, Math.min(n, t * n)), i = Math.min(n - 1, Math.floor(v)), f = v - i;
    f = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    var a = stops[i], b = stops[i + 1];
    /* non-fit stops are painting widths per 1000 CSS px: the same framing on every screen, and never
       sharper-than-photographed on a standard display (retina screens see the same view at their own sharpness) */
    var css = W / (this.dpr || 1);
    /* sharpness floor: never magnify the finest photograph more than 2x in device pixels */
    var finest = this.macroW ? this.macroW / this.cfg.rect.w : this.texW;      /* texture px per painting width */
    var minW = W / (finest * 2.6);
    function eff(st) { return st.w === "fit" ? fitW : Math.min(fitW, Math.max(minW, st.min || 0, st.w * css / 1000)); }   /* min: narrow frames keep each stop recognisable */
    var aw = eff(a), bw = eff(b);
    var ax = a.w === "fit" ? 0.5 : a.x, ay = a.w === "fit" ? 0.5 / this.cfg.aspect : a.y;
    var bx = b.w === "fit" ? 0.5 : b.x, by = b.w === "fit" ? 0.5 / this.cfg.aspect : b.y;
    return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, w: aw * Math.pow(bw / aw, f), stop: Math.round(v) };
  };
  Stage.prototype.draw = function () {
    if (!this.ready) return;
    var gl = this.gl, u = this.u, W = this.canvas.width, H = this.canvas.height, cam = this.camera(this.progress);
    var scale = W / cam.w;                                                     /* device px per painting unit */
    gl.uniform2f(u.F, W, H); gl.uniform3f(u.CAM, cam.x, cam.y, scale);
    if (this.cfg.macro) {
      var density = scale / this.texW;                                         /* device px per whole-texture px */
      gl.uniform1f(u.MIX, Math.max(0, Math.min(1, (density - 0.75) / 0.5)));
    }
    var dl = this.defaultLight();
    var lx = this.user ? this.light[0] : dl[0], ly = this.user ? this.light[1] : dl[1];
    gl.uniform3f(u.L, lx, ly, 0.55);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var s = cam.stop;
    this.labels.forEach(function (el, i) { el.classList.toggle("is-current", i === s); });
  };
  /* without a pointer, the light turns slowly from upper left to upper right as the visitor approaches */
  Stage.prototype.defaultLight = function () {
    var a = (-140 + 100 * this.progress) * Math.PI / 180;
    return [Math.cos(a) * 0.95, -Math.sin(a) * 0.95];
  };
  Stage.prototype.aim = function (x, y) {
    this.user = true; this.target = [x, y]; var self = this;
    if (!this.raf) this.raf = requestAnimationFrame(function tick() {
      self.light[0] += (self.target[0] - self.light[0]) * 0.14; self.light[1] += (self.target[1] - self.light[1]) * 0.14; self.draw();
      if (Math.abs(self.target[0] - self.light[0]) + Math.abs(self.target[1] - self.light[1]) > 0.002) self.raf = requestAnimationFrame(tick); else self.raf = 0;
    });
  };
  Stage.prototype.bind = function () {
    var self = this, el = this.canvas;
    function at(x, y) { var r = el.getBoundingClientRect(); self.aim(((x - r.left) / r.width - 0.5) * 2.4, -((y - r.top) / r.height - 0.5) * 2.4); }
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen") at(e.clientX, e.clientY); });
    el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { self.light = self.defaultLight(); self.user = false; self.draw(); } });
    el.addEventListener("touchstart", function (e) { at(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    el.addEventListener("touchmove", function (e) { at(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    this.el.addEventListener("keydown", function (e) {
      var s = 0.25, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (!m) return; e.preventDefault(); var base = self.user ? self.target : self.defaultLight();
      self.aim(Math.max(-1.2, Math.min(1.2, base[0] + m[0])), Math.max(-1.2, Math.min(1.2, base[1] + m[1])));
    });
  };
  Stage.prototype.onScroll = function () {
    var r = this.section.getBoundingClientRect(), vh = window.innerHeight;
    var span = r.height - vh; var t = span > 0 ? -r.top / span : 0;
    t = Math.max(0, Math.min(1, t));
    if (Math.abs(t - this.progress) > 0.0005) { this.progress = t; this.draw(); }
  };

  /* ---------------------------------------------------------------- stages */
  var CONFIGS = {
    landscape: {
      aspect: 1800 / 2403, fit: 1.12, relief: 0.55, bg: [0.957, 0.945, 0.922],
      whole: "landscape-whole", wholeNormal: "landscape-whole-normal",
      macro: "landscape-macro", macroNormal: "landscape-macro-normal",
      rect: { x: 410 / 2316, y: 1420 / 3092, w: 1816 / 2316, h: 1196 / 3092 },
      stops: [{ w: "fit" }, { x: 0.51, y: 0.82, w: 0.5, min: 0.6 }, { x: 0.436, y: 0.742, w: 0.29, min: 0.24 }, { x: 0.425, y: 0.733, w: 0.155 }]
    },
    gold: {
      aspect: 3600 / 1340, fit: 1.1, relief: 0.6, bg: [0.071, 0.063, 0.051],
      whole: "white-gold-colour", wholeNormal: "white-gold-normal", metal: "white-gold-metal",
      stops: [{ w: "fit" }, { x: 0.34, y: 0.16, w: 0.43, min: 0.42 }, { x: 0.32, y: 0.19, w: 0.28, min: 0.2 }]
    }
  };

  var stages = [];
  function startStages() {
    if (reduced) return;
    var probe = document.createElement("canvas");
    if (!(probe.getContext("webgl"))) return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-tm-stage]"), function (el) {
      var st = new Stage(el, CONFIGS[el.getAttribute("data-tm-stage")]);
      st.section.classList.add("is-live");               /* reserve the final layout at once, so nothing below shifts later */
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting || st.started) return;
        st.started = true; io.disconnect();
        st.init().then(function () {
          st.resize(); st.bind(); st.onScroll(); stages.push(st);
        }).catch(function (err) { st.section.classList.remove("is-live"); st.section.classList.add("is-static"); if (window.console) console.warn("Stage fallback:", err.message); });
      }, { rootMargin: "120% 0px" });
      io.observe(st.section);
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; stages.forEach(function (s) { s.onScroll(); }); });
    }, { passive: true });
    window.addEventListener("resize", function () { stages.forEach(function (s) { s.resize(); s.onScroll(); }); });
  }
  root.classList.add(reduced ? "tm-reduced" : "tm-motion");
  startStages();

  /* ---------------------------------------------------------------- ridgelines (static drawing) */
  var ridges = root.querySelector("[data-tm-ridges]");
  if (ridges) {
    fetch(ASSET + "data/ridges.json").then(function (r) { return r.json(); }).then(function (R) {
      Array.prototype.forEach.call(ridges.querySelectorAll("[data-ridge]"), function (svg) {
        var c = R[svg.getAttribute("data-ridge")], n = c.y.length, lo = Math.min.apply(null, c.y), hi = Math.max.apply(null, c.y);
        var d = c.y.map(function (y, j) { return (j ? "L" : "M") + (1000 * j / (n - 1)).toFixed(1) + " " + (8 + 84 * (y - lo) / (hi - lo || 1)).toFixed(1); }).join(" ");
        svg.querySelector("path").setAttribute("d", d);
      });
      /* the same line, drawn over its painting at its real position */
      Array.prototype.forEach.call(ridges.querySelectorAll("[data-ridge-on]"), function (svg) {
        var c = R[svg.getAttribute("data-ridge-on")], n = c.y.length;
        svg.querySelector("path").setAttribute("d", c.y.map(function (y, j) {
          return (j ? "L" : "M") + (1000 * (c.x[0] + (c.x[1] - c.x[0]) * j / (n - 1))).toFixed(1) + " " + (1000 * y).toFixed(1); }).join(" "));
      });
    }).catch(function () {});
  }

  /* ---------------------------------------------------------------- full-image viewer */
  var dialog = root.querySelector(".tm-viewer");
  if (dialog && typeof dialog.showModal === "function") {
    var img = dialog.querySelector("img"), cap = dialog.querySelector("p");
    Array.prototype.forEach.call(root.querySelectorAll("[data-tm-full]"), function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault(); img.src = a.getAttribute("href"); img.alt = a.querySelector("img").alt; cap.textContent = a.getAttribute("data-tm-full");
        dialog.showModal();
      });
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog || e.target.closest("button")) dialog.close(); });
    dialog.addEventListener("close", function () { img.removeAttribute("src"); });
  }
})();
