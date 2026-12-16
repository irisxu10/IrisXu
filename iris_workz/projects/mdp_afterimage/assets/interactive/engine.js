/* Afterimage — exposure engine (WebGL2).
 *
 * The field is a sheet of light-sensitive material. A light source moves over
 * it; every pixel records how much light it received, for how long.
 *
 *   deposit  – the light this frame. A moving Gaussian source is integrated
 *              exactly along its path, so a pixel's exposure is proportional
 *              to the time the light spent over it: fast = thin and dim,
 *              slow = dense, still = accumulates. Two components, as in the
 *              2025 photographs: a small hand-held light (thin trails, with a
 *              slight PWM flicker that breaks up at speed) and a broad soft
 *              "presence" that only builds where the source stays.
 *   fast     – recent exposure; fades in about a second (the afterimage).
 *   slow     – accumulated exposure; decays slowly, and the deeper it is the
 *              longer it lasts. Returning to an exposed place builds faster.
 *   layer    – earlier exposures kept on the same frame (multiple exposure).
 *   final    – film-like exposure curve, warm where most time collected,
 *              red-orange halation around highlights, grain.
 *
 * Buffers are RG16F (r = hand-held light, g = presence) at CSS-pixel
 * resolution (capped), drawn to the screen at device resolution.
 */
(function () {
  "use strict";

  var VS = "#version 300 es\n" +
    "in vec2 a; uniform vec4 rect; out vec2 uv;\n" +
    "void main(){ vec2 p = mix(rect.xy, rect.zw, a*0.5+0.5); uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }";

  var HEAD = "#version 300 es\nprecision highp float;\nin vec2 uv;\n";

  // One light path segment, p0 -> p1 over dt seconds (simulation pixels).
  var FS_DEPOSIT = HEAD +
    "uniform vec2 p0, p1; uniform float dt, rPen, rPres, iPen, iPres, t0, hz, still;\n" +
    "out vec4 o;\n" +
    "float erf_(float x){ float s = sign(x); x = abs(x); float t = 1.0/(1.0+0.3275911*x);\n" +
    "  float y = 1.0-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*exp(-x*x); return s*y; }\n" +
    // fraction of dt the source spent over this pixel (Gaussian radius r)
    "float cover(vec2 p, float r, out float xr){\n" +
    "  vec2 d = p1-p0; float L = length(d);\n" +
    "  if (L < 0.01*r){ xr = 0.0; vec2 q = p-p0; return exp(-dot(q,q)/(r*r)); }\n" +
    "  vec2 u = d/L; vec2 q = p-p0; float x = dot(q,u); float y = q.x*u.y-q.y*u.x; xr = clamp(x/L,0.0,1.0);\n" +
    "  return exp(-y*y/(r*r)) * (0.886227*r/L) * 0.5*(erf_((L-x)/r)+erf_(x/r)) * 2.0; }\n" +
    "float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\n" +
    "float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);\n" +
    "  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }\n" +
    "float fbm(vec2 p){ return 0.55*vn(p) + 0.3*vn(p*2.03+7.1) + 0.15*vn(p*4.1+3.3); }\n" +
    "void main(){\n" +
    "  vec2 p = gl_FragCoord.xy; float xr;\n" +
    "  float xr3; float cPen = cover(p, rPen, xr) + 0.05*(1.0-still)*cover(p, rPen*5.0, xr3);\n" +
    "  float v = length(p1-p0)/max(dt,1e-4); float spacing = v/hz;\n" +
    "  float depth = smoothstep(6.0*rPen, 18.0*rPen, spacing);\n" +
    "  float pwm = smoothstep(-0.35, 0.65, sin(6.2831853*hz*(t0+dt*xr)));\n" +
    "  float m = mix(1.0, 0.08 + 0.92*pwm, depth*0.9) * (0.7 + 0.6*vn(vec2(t0*2.3, 4.7)));\n" +
    "  float xr2; float cPres = cover(p, rPres, xr2);\n" +
    // uneven development: the soft light never settles as a clean disc
    "  float tt = t0*0.06; cPres *= 0.35 + 1.3*fbm(p/(rPres*0.55) + vec2(tt, -tt*0.7));\n" +
    "  o = vec4(iPen*dt*m*cPen, iPres*dt*cPres, 0.0, 1.0); }";

  // fast & slow memory update (MRT)
  var FS_UPDATE = HEAD +
    "uniform sampler2D F, S, D; uniform float dt, tauF, gainS;\n" +
    "layout(location=0) out vec4 oF; layout(location=1) out vec4 oS;\n" +
    "void main(){ ivec2 c = ivec2(gl_FragCoord.xy);\n" +
    "  vec2 f = texelFetch(F,c,0).rg, s = texelFetch(S,c,0).rg, d = texelFetch(D,c,0).rg;\n" +
    "  f = f*exp(-dt/tauF) + d;\n" +
    "  vec2 tau = 10.0 + 170.0*smoothstep(0.12, 1.6, s);\n" +
    "  vec2 rep = 1.0 + 1.8*smoothstep(0.03, 0.9, s);\n" +
    "  s = s*exp(-dt/tau) + d*gainS*rep;\n" +
    "  oF = vec4(f,0.,1.); oS = vec4(s,0.,1.); }";

  // externally supplied exposure (camera presence), added straight to deposit
  var FS_TEX = HEAD +
    "uniform sampler2D T; uniform float gain; out vec4 o;\n" +
    "void main(){ float v = texture(T, vec2(1.0-uv.x, 1.0-uv.y)).r; o = vec4(v*gain*0.15, v*gain, 0., 1.); }";

  var FS_COPY = HEAD +
    "uniform sampler2D T; uniform float k; out vec4 o; void main(){ o = vec4(texture(T,uv).rg*k,0.,1.); }";

  // layer' = layer*k + fast + slow
  var FS_BAKE = HEAD +
    "uniform sampler2D L, F, S; uniform float k; uniform vec2 px; out vec4 o;\n" +
    "void main(){ ivec2 c = ivec2(gl_FragCoord.xy);\n" +
    "  vec2 l = texture(L,uv).rg*0.4 + (texture(L,uv+vec2(px.x,0.)).rg + texture(L,uv-vec2(px.x,0.)).rg + texture(L,uv+vec2(0.,px.y)).rg + texture(L,uv-vec2(0.,px.y)).rg)*0.15;\n" +
    "  vec2 now = texelFetch(F,c,0).rg + texelFetch(S,c,0).rg;\n" +
    // the newest kept exposure goes in at full strength; what was already there recedes
    "  o = vec4(l*k + now, 0.0, 1.0); }";

  var TONE =
    "vec3 tone(vec2 e){\n" +
    "  float yp = 1.0-exp(-e.x*1.6);\n" +
    "  float yq = 1.0-exp(-e.y*0.85);\n" +
    "  vec3 cp = mix(vec3(0.80,0.84,0.88), vec3(1.0,0.98,0.94), smoothstep(0.55,1.0,yp)) * yp;\n" +
    "  vec3 cq = mix(vec3(0.74,0.73,0.71), vec3(1.0,0.80,0.58), smoothstep(0.30,0.95,yq)) * yq;\n" +
    "  cq = mix(cq, vec3(1.0,0.95,0.86), smoothstep(0.93,1.0,yq));\n" +
    "  return 1.0-(1.0-cp)*(1.0-cq); }\n";

  // highlights for halation, at reduced resolution
  var FS_BRIGHT = HEAD + TONE +
    "uniform sampler2D F, S, L; out vec4 o;\n" +
    "void main(){ vec2 e = texture(F,uv).rg + texture(S,uv).rg + texture(L,uv).rg;\n" +
    "  vec3 c = tone(e); float y = dot(c, vec3(0.299,0.587,0.114));\n" +
    "  o = vec4(smoothstep(0.42, 1.0, y), 0., 0., 1.); }";

  var FS_BLUR = HEAD +
    "uniform sampler2D T; uniform vec2 dir; out vec4 o;\n" +
    "void main(){ float w[7]; w[0]=0.1964825501511404; w[1]=0.2969069646728344; w[2]=0.09447039785044732; w[3]=0.010381362401148057;\n" +
    "  float s = texture(T,uv).r*w[0];\n" +
    "  for(int i=1;i<4;i++){ vec2 d = dir*(float(i)*2.0-0.5); s += (texture(T,uv+d).r + texture(T,uv-d).r)*w[i]; }\n" +
    "  o = vec4(s/0.99,0.,0.,1.); }";

  var FS_FINAL = HEAD + TONE +
    "uniform sampler2D F, S, L, H; uniform float seed, grain; uniform vec2 dres; out vec4 o;\n" +
    // integer PCG hash: uncorrelated grain (a float hash left faint vertical bands)
    "uvec2 pcg(uvec2 v){ v = v*1664525u + 1013904223u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v >> 16u;\n" +
    "  v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v >> 16u; return v; }\n" +
    "float hash(vec2 p){ uvec2 h = pcg(uvec2(ivec2(p) + 32768)); return float(h.x ^ h.y) * (1.0/4294967295.0); }\n" +
    "void main(){\n" +
    "  vec2 now = texture(F,uv).rg + texture(S,uv).rg; vec2 old = texture(L,uv).rg;\n" +
    "  vec2 e = now + old;\n" +
    "  vec3 c = tone(e);\n" +
    "  float age = (old.x + old.y) / max(1e-4, e.x + e.y);\n" +
    "  float yy = dot(c, vec3(0.299,0.587,0.114));\n" +
    "  c = mix(c, yy*vec3(0.80,0.86,0.94), age*0.75);\n" +
    "  float h = texture(H,uv).r;\n" +
    "  c += h*vec3(0.42,0.17,0.09) + h*h*vec3(0.10,0.09,0.08);\n" +
    "  vec3 base = vec3(0.032,0.029,0.026);\n" +
    "  vec2 q = uv-0.5; q.x *= dres.x/dres.y; base *= 1.0 - 0.55*dot(q,q);\n" +
    "  c = 1.0-(1.0-base)*(1.0-c);\n" +
    "  vec2 g = floor(gl_FragCoord.xy);\n" +
    "  float sd = floor(seed*977.0);\n" +
    "  float n = (hash(g + vec2(sd, 0.0)) + hash(g + vec2(0.0, sd + 4099.0)) - 1.0);\n" +
    "  float y = dot(c, vec3(0.299,0.587,0.114));\n" +
    "  c += n*grain*(0.022 + 0.16*y*(1.0-y));\n" +
    "  o = vec4(clamp(c,0.0,1.0),1.0); }";

  function Engine(canvas) {
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no-webgl2");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no-float-target");
    gl.getExtension("OES_texture_float_linear");
    this.gl = gl; this.canvas = canvas;

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var self = this;
    function prog(fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      });
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, info.name); }
      return { p: p, u: u };
    }
    this.P = {
      deposit: prog(FS_DEPOSIT), update: prog(FS_UPDATE), tex: prog(FS_TEX), copy: prog(FS_COPY),
      bake: prog(FS_BAKE), bright: prog(FS_BRIGHT), blur: prog(FS_BLUR), final: prog(FS_FINAL)
    };
    this.t = {}; this.w = 0; this.h = 0;
  }

  Engine.prototype.makeTarget = function (w, h) {
    var gl = this.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex: tex, fb: fb, w: w, h: h };
  };

  Engine.prototype.free = function (t) { if (!t) return; this.gl.deleteTexture(t.tex); this.gl.deleteFramebuffer(t.fb); };

  // sim size in simulation pixels, device size in canvas pixels
  Engine.prototype.resize = function (sw, sh, dw, dh) {
    var gl = this.gl, old = this.t, self = this;
    this.canvas.width = dw; this.canvas.height = dh;
    if (sw === this.w && sh === this.h) return;
    var t = {};
    ["F0", "F1", "S0", "S1", "L0", "L1", "D"].forEach(function (k) { t[k] = self.makeTarget(sw, sh); });
    var hw = Math.max(8, Math.round(sw / 4)), hh = Math.max(8, Math.round(sh / 4));
    t.H0 = this.makeTarget(hw, hh); t.H1 = this.makeTarget(hw, hh);
    t.mrt = gl.createFramebuffer();
    // carry existing exposure across a resize (e.g. mobile toolbars)
    if (this.w) {
      [["F", old.F], ["S", old.S], ["L", old.L]].forEach(function (pair) {
        self.pass(self.P.copy, t[pair[0] + "0"], function (u) { self.bindTex(0, pair[1].tex, u.T); gl.uniform1f(u.k, 1); });
      });
      ["F0", "F1", "S0", "S1", "L0", "L1", "D", "H0", "H1"].forEach(function (k) { self.free(old[k]); });
      gl.deleteFramebuffer(old.mrt);
    }
    t.F = t.F0; t.Fn = t.F1; t.S = t.S0; t.Sn = t.S1; t.L = t.L0; t.Ln = t.L1;
    this.t = t; this.w = sw; this.h = sh;
  };

  Engine.prototype.bindTex = function (unit, tex, loc) {
    var gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit);
  };

  Engine.prototype.pass = function (P, target, setup, rect) {
    var gl = this.gl;
    gl.useProgram(P.p);
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, target.w, target.h); }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); }
    gl.uniform4fv(P.u.rect, rect || [-1, -1, 1, 1]);
    setup(P.u);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  Engine.prototype.beginDeposit = function () {
    var gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.t.D.fb);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  };

  // s: {x0,y0,x1,y1 (sim px, y down), dt, t0, rPen, rPres, iPen, iPres, still 0..1}
  Engine.prototype.deposit = function (s) {
    var gl = this.gl, w = this.w, h = this.h;
    var y0 = h - s.y0, y1 = h - s.y1, pad = 3.2 * Math.max(s.rPen, s.rPres);
    var x0 = Math.min(s.x0, s.x1) - pad, x1 = Math.max(s.x0, s.x1) + pad;
    var ya = Math.min(y0, y1) - pad, yb = Math.max(y0, y1) + pad;
    var rect = [x0 / w * 2 - 1, ya / h * 2 - 1, x1 / w * 2 - 1, yb / h * 2 - 1];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD);
    this.pass(this.P.deposit, this.t.D, function (u) {
      gl.uniform2f(u.p0, s.x0, y0); gl.uniform2f(u.p1, s.x1, y1);
      gl.uniform1f(u.dt, s.dt); gl.uniform1f(u.t0, s.t0 % 1000); gl.uniform1f(u.hz, 41.0);
      gl.uniform1f(u.rPen, s.rPen); gl.uniform1f(u.rPres, s.rPres);
      gl.uniform1f(u.iPen, s.iPen); gl.uniform1f(u.iPres, s.iPres); gl.uniform1f(u.still, s.still || 0);
    }, rect);
    gl.disable(gl.BLEND);
  };

  Engine.prototype.depositTexture = function (tex, gain) {
    var gl = this.gl, self = this;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.pass(this.P.tex, this.t.D, function (u) { self.bindTex(0, tex, u.T); gl.uniform1f(u.gain, gain); });
    gl.disable(gl.BLEND);
  };

  Engine.prototype.update = function (dt) {
    var gl = this.gl, t = this.t, self = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.mrt);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.Fn.tex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, t.Sn.tex, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, this.w, this.h);
    var P = this.P.update;
    gl.useProgram(P.p);
    gl.uniform4fv(P.u.rect, [-1, -1, 1, 1]);
    this.bindTex(0, t.F.tex, P.u.F); this.bindTex(1, t.S.tex, P.u.S); this.bindTex(2, t.D.tex, P.u.D);
    gl.uniform1f(P.u.dt, dt); gl.uniform1f(P.u.tauF, 1.1); gl.uniform1f(P.u.gainS, 0.24);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var a = t.F; t.F = t.Fn; t.Fn = a; a = t.S; t.S = t.Sn; t.Sn = a;
  };

  // keep the current exposure as an earlier moment; older moments recede by k
  Engine.prototype.bake = function (k) {
    var gl = this.gl, t = this.t, self = this;
    this.pass(this.P.bake, t.Ln, function (u) {
      self.bindTex(0, t.L.tex, u.L); self.bindTex(1, t.F.tex, u.F); self.bindTex(2, t.S.tex, u.S); gl.uniform1f(u.k, k);
      gl.uniform2f(u.px, 2.2 / self.w, 2.2 / self.h);
    });
    var a = t.L; t.L = t.Ln; t.Ln = a;
    this.clear(["F", "S"]);
  };

  Engine.prototype.clear = function (keys) {
    var gl = this.gl, t = this.t;
    (keys || ["F", "S", "L"]).forEach(function (k) {
      [t[k], t[k + "n"]].forEach(function (x) { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); });
    });
  };

  Engine.prototype.render = function (seed, grain) {
    var gl = this.gl, t = this.t, self = this;
    this.pass(this.P.bright, t.H0, function (u) { self.bindTex(0, t.F.tex, u.F); self.bindTex(1, t.S.tex, u.S); self.bindTex(2, t.L.tex, u.L); });
    this.pass(this.P.blur, t.H1, function (u) { self.bindTex(0, t.H0.tex, u.T); gl.uniform2f(u.dir, 1 / t.H0.w, 0); });
    this.pass(this.P.blur, t.H0, function (u) { self.bindTex(0, t.H1.tex, u.T); gl.uniform2f(u.dir, 0, 1 / t.H0.h); });
    this.pass(this.P.final, null, function (u) {
      self.bindTex(0, t.F.tex, u.F); self.bindTex(1, t.S.tex, u.S); self.bindTex(2, t.L.tex, u.L); self.bindTex(3, t.H0.tex, u.H);
      gl.uniform1f(u.seed, seed); gl.uniform1f(u.grain, grain); gl.uniform2f(u.dres, self.canvas.width, self.canvas.height);
    });
  };

  // average exposure (r, g) in a small window around a sim-pixel point; for tests and descriptions
  Engine.prototype.sample = function (x, y, r) {
    var gl = this.gl, t = this.t, out = 0, n = 0, res = [0, 0];
    r = r || 2;
    var x0 = Math.max(0, Math.round(x - r)), y0 = Math.max(0, Math.round(this.h - y - r));
    var w = Math.min(this.w - x0, 2 * r + 1), h = Math.min(this.h - y0, 2 * r + 1);
    if (w <= 0 || h <= 0) return res;
    var px = new Float32Array(w * h * 4);
    ["F", "S", "L"].forEach(function (k) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t[k].fb);
      gl.readPixels(x0, y0, w, h, gl.RGBA, gl.FLOAT, px);
      for (var i = 0; i < w * h; i++) { res[0] += px[i * 4] / (w * h); res[1] += px[i * 4 + 1] / (w * h); }
    });
    return res;
  };

  window.AF_ENGINE = { Engine: Engine };
})();
