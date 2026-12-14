/* The Mountain Field — a responsive surface built from photographs of The Mountain Is You.
   2026 digital translation by Iris Xu. The paintings themselves were never interactive.

   Vocabulary
     wheel / pinch      distance (zoom about the pointer)
     pointer position   light direction (raking light, never a spotlight)
     press              contact — only once the visitor is close enough
     drag               disturbance; speed widens and deepens it
     release            the trace holds, then the paint slowly recovers
     1–8, ← →           move between the eight works      R  reset this surface
     + −                distance from the keyboard        Space  press at the centre

   System
     photograph + image-derived normal map (+ metal mask)      static textures
     interaction field  RGBA16F  r = height, gb = paint shift, a = memory (hold)
     sim pass   stamps the gesture into the field and relaxes it (ping-pong)
     render     camera → painting uv → shifted colour, image normal + field normal → raking light,
                plus a thin iso-line wherever the visitor has displaced the paint */
(function () {
  "use strict";
  var D = window.MOUNTAIN_FIELD, root = document.querySelector(".mf");
  var canvas = root.querySelector("canvas");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = Math.min(screen.width, screen.height) < 820;
  var hud = {
    n: root.querySelector("[data-mf-n]"), hint: root.querySelector("[data-mf-hint]"), meta: root.querySelector("[data-mf-meta]"),
    nav: Array.prototype.slice.call(root.querySelectorAll("[data-mf-go]")),
    ridge: root.querySelector("[data-mf-ridge] path"), live: root.querySelector("[data-mf-live]"),
    carry: root.querySelector("[data-mf-carry]")
  };

  /* ------------------------------------------------------------------ no-WebGL fallback: the photograph, a manual distance, the same 01–08 */
  var fbOn = false;
  function fallback(why) {
    if (why) console.warn(why);
    root.classList.remove("is-live"); root.classList.add("is-fallback");
    if (fbOn) return; fbOn = true;
    var img = root.querySelector("[data-mf-fallback]"), range = root.querySelector("[data-mf-scale]"), fi = 0;
    function show(i) {
      fi = (i + D.works.length) % D.works.length; var w = D.works[fi];
      img.src = w.fallback; img.alt = w.alt; img.style.transform = ""; if (range) range.value = 1;
      hud.n.textContent = (w.n < 10 ? "0" : "") + w.n;
      hud.nav.forEach(function (b, j) { b.setAttribute("aria-current", j === fi ? "true" : "false"); });
      hud.live.textContent = "Work " + w.n + " of 8.";
    }
    if (range) range.addEventListener("input", function () { img.style.transform = "scale(" + range.value + ")"; });
    hud.nav.forEach(function (b, j) { b.addEventListener("click", function () { show(j); }); });
    window.addEventListener("keydown", function (e) {
      if (/^[1-8]$/.test(e.key)) show(+e.key - 1);
      else if (e.key === "ArrowRight") show(fi + 1); else if (e.key === "ArrowLeft") show(fi - 1);
    });
    var h = parseInt((location.hash || "").slice(1), 10); show(h >= 1 && h <= 8 ? h - 1 : 3);
  }

  /* ------------------------------------------------------------------ WebGL2 setup */
  var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  var floatOK = gl && (gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  if (!gl) { fallback(); return; }
  root.classList.add("is-live");
  if (!floatOK) root.classList.add("no-contact");

  var VS = "#version 300 es\nin vec2 p;out vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var SIM = [
    "#version 300 es", "precision highp float;", "in vec2 vUv;out vec4 o;",
    "uniform sampler2D F;uniform vec2 T;uniform float A;",
    "uniform vec2 P0,P1,DIRV;uniform float R,AMT,DEPTH,RIM,DRAG,HOLD,REC,DIFF,DT,CLEAR;",
    "uniform vec4 GAPS;uniform float NG;",
    "uniform sampler2D DM;uniform float DIRK,DENK,MEMK;",                     /* image-derived response map: painted direction + density */
    "float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}",
    "float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-12),0.,1.);return length(pa-ba*h);}",
    "float panel(float x){float i=0.;if(NG>.5&&x>GAPS.x)i+=1.;if(NG>1.5&&x>GAPS.z)i+=1.;return i;}",
    "float gap(float x){return((NG>.5&&x>GAPS.x&&x<GAPS.y)||(NG>1.5&&x>GAPS.z&&x<GAPS.w))?1.:0.;}",
    "void main(){",
    "  vec2 uv=vec2(vUv.x,1.-vUv.y);",                                   /* field row 0 = top of the painting */
    "  vec4 s=texture(F,vUv);",
    "  if(CLEAR>.5){o=vec4(0.);return;}",
    "  vec3 dm=texture(DM,uv).rgb;vec2 dv=dm.rg*2.-1.;",
    "  float coh=smoothstep(.04,.45,length(dv))*DIRK;float an=.5*atan(dv.y,dv.x+1e-6);",   /* moderate brushwork already counts */
    "  vec2 sd=vec2(cos(an),sin(an)),sn=vec2(-sd.y,sd.x);",                  /* sd: the painted stroke direction here (y down) */
    "  float dens=mix(.5,dm.b,DENK);",
    "  vec4 nb=(texture(F,vUv+vec2(T.x,0.))+texture(F,vUv-vec2(T.x,0.))+texture(F,vUv+vec2(0.,T.y))+texture(F,vUv-vec2(0.,T.y)))*.25;",
    "  vec2 st=vec2(sd.x,-sd.y)*T*1.5;vec4 na=(texture(F,vUv+st)+texture(F,vUv-st))*.5;",
    "  nb=mix(nb,na,coh*.8);",                                                /* a trace relaxes along the brushwork, not evenly */
    "  float held=smoothstep(0.,.6,s.w);",
    "  s.xyz=mix(s.xyz,nb.xyz,DIFF*(1.-.7*held)*(1.3-.6*dens));",           /* dense paint spreads less */
    "  if(AMT>0.){",
    "    vec2 p=vec2(uv.x,uv.y/A),a=vec2(P0.x,P0.y/A),b=vec2(P1.x,P1.y/A);",
    "    float g=vn(p/R*2.2)*.65+vn(p/R*6.)*.35;",                                  /* paint tears, it does not flow */
    "    vec2 pa=p-a,ba=b-a;float hh=clamp(dot(pa,ba)/max(dot(ba,ba),1e-12),0.,1.);vec2 e=pa-ba*hh;",
    "    vec2 ee=vec2(dot(e,sd)/(1.+.9*coh),dot(e,sn)*(1.+.3*coh));",          /* the mark lengthens along the painted grain */
    "    float d=length(ee)/R*(.8+(.25+.45*dens)*g);float f=exp(-pow(d,4.)*1.6)*(.65+.5*g);",
    "    vec2 gv=vec2(DIRV.x,DIRV.y/A);float gm=length(gv);vec2 gd=gm>1e-9?gv/gm:vec2(0.);",
    "    float res=coh*(1.-abs(dot(gd,sd)))*step(1e-9,gm);",                    /* crossing the brushwork meets resistance */
    "    float rim=exp(-pow((d-1.15)/.3,2.));",                           /* paint pushed aside piles up around the contact */
    "    float k=AMT*((panel(uv.x)==panel(P1.x)&&gap(uv.x)<.5)?1.:0.);",   /* triptych: never across the wall between panels */
    "    s.x+=k*(-DEPTH*(1.-.35*res)*(1.15-.3*dens)*f+RIM*(1.+1.3*res)*rim*(1.-smoothstep(0.,RIM*.8,s.x)));",   /* a ridge of displaced paint, which stops growing */
    "    vec2 og=mix(gv,dot(gv,sd)*sd*1.35,coh);",                               /* dragged paint follows the grain */
    "    s.yz+=DRAG*(1.25-.5*dens)*k*f*vec2(og.x,og.y*A);",
    "    s.w=min(1.,s.w+k*f*4.*MEMK*(.8+.4*dens));",
    "  }",
    "  s.w=max(0.,s.w-DT/HOLD);",                                          /* contact → trace → hold → recovery */
    "  float rate=REC*(1.-smoothstep(0.,.2,s.w));",                         /* nothing relaxes until the hold has run out */
    "  s.xyz*=max(0.,1.-rate*DT);",
    "  s.x=clamp(s.x,-1.4,.9);s.yz=clamp(s.yz,vec2(-.02),vec2(.02));",
    "  o=s;}"
  ].join("\n");
  var REN = [
    "#version 300 es", "precision highp float;", "out vec4 o;",
    "uniform sampler2D WC,WN,MM,MC,MN,F;",
    "uniform vec2 FR,FT;uniform vec3 CAM,L,BG;uniform float A,MIX,K,MET,HASM,FK,SHIFT,REVEAL,TRACE,DARK;uniform vec4 RR;",
    "vec3 lit(vec3 base,vec3 n,float m,vec3 l,float k){",
    "  float d=dot(n,l);float sh=max(.5,1.+k*(d-l.z));",
    "  vec3 h=normalize(l+vec3(0.,0.,1.));float nh=max(dot(n,h),0.);",
    "  float sp=pow(nh,80.)*1.1+pow(nh,16.)*.12;",
    "  vec3 c=base*sh*mix(1.,mix(.86,1.04,pow(nh,6.)),m*MET);",
    "  c*=mix(vec3(1.),vec3(1.03,1.,.94),clamp((1.-sh)*2.,0.,1.));",            /* shadow on paint is warm, not grey */
    "  return c+base*vec3(1.05,.95,.8)*sp*m*MET*.32;}",
    "vec3 colourAt(vec2 su){vec3 b=texture(WC,su).rgb;",
    "  if(HASM>.5&&MIX>0.){vec2 q=(su-RR.xy)/RR.zw;",
    "    if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float e=smoothstep(0.,.04,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));b=mix(b,texture(MC,q).rgb,MIX*e);}}",
    "  return b;}",
    "void main(){",
    "  vec2 f=vec2(gl_FragCoord.x,FR.y-gl_FragCoord.y);",
    "  vec2 p=CAM.xy+(f-FR*.5)/CAM.z;vec2 uv=vec2(p.x,p.y*A);",
    "  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){o=vec4(BG,1.);return;}",
    "  vec2 fu=vec2(uv.x,1.-uv.y);vec4 s=texture(F,fu);",
    "  float hx=texture(F,fu+vec2(FT.x,0.)).x-texture(F,fu-vec2(FT.x,0.)).x;",
    "  float hy=texture(F,fu-vec2(0.,FT.y)).x-texture(F,fu+vec2(0.,FT.y)).x;",   /* d(height)/d(row, downward) */
    "  vec2 su=clamp(uv-s.yz*SHIFT,0.,1.);",                                     /* paint dragged a few pixels, not liquid */
    "  vec3 l=normalize(L);",
    "  vec3 n=normalize(texture(WN,su).xyz*2.-1.);",
    "  float tex=.55+1.6*length(n.xy);",                                          /* pressed paint keeps its own grain */
    "  vec2 fg=vec2(-hx,hy)*FK*tex;fg*=min(1.,.55/max(length(fg),1e-4));",        /* paint walls are steep, never cliffs */
    "  n=normalize(n+vec3(fg,0.));",                                  /* the visitor's relief joins the painting's */
    "  float m=texture(MM,su).r*MET;",
    "  vec3 base=colourAt(su);",
    "  vec2 off=s.yz*SHIFT;float ol=length(off);",
    "  if(ol>2e-4){vec3 acc=base;",                                               /* dragged paint smears along the gesture */
    "    for(int i=1;i<7;i++){float t=float(i)/6.;acc+=colourAt(clamp(su+off*t*1.6,0.,1.));}",
    "    base=mix(base,acc/7.,.8*smoothstep(2e-4,.003,ol));}",
    "  if(HASM>.5&&MIX>0.){vec2 q=(su-RR.xy)/RR.zw;",
    "    if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float e=smoothstep(0.,.04,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));",
    "      vec3 mn=normalize(texture(MN,q).xyz*2.-1.);",
    "      n=normalize(mix(n,normalize(mn+vec3(fg,0.)),MIX*e));}}",
    "  vec3 c=lit(base,n,m,l,K);",
    "  c*=1.-.04*clamp(-s.x,0.,1.5);",                                        /* pressed-in paint holds a little shadow */
    "  c*=1.+REVEAL*s.w*max(dot(n,l),0.)*.9*(1.-smoothstep(.15,.6,dot(base,vec3(.299,.587,.114))));",                                /* dark works: contact lets the light in */
    "  float lum=dot(base,vec3(.299,.587,.114));",
    "  float hv=s.x*3.5+(lum-.5)*.9+(n.x+n.y)*.35;float fw=max(fwidth(hv),1e-4);",
    "  float line=1.-smoothstep(0.,1.1,(.5-abs(fract(hv)-.5))/fw);",                 /* one-pixel iso-line of the displaced height */
    "  line*=smoothstep(.05,.18,abs(s.x))*smoothstep(.02,.3,s.w+.25*abs(s.x));",
    "  line*=smoothstep(.3,.5,fract(lum*7.+n.x*2.));",                      /* broken by the paint underneath */
    "  vec3 tc=mix(vec3(.13,.11,.09),mix(base,vec3(.62,.66,.72),.55),DARK);",      /* on dark paint the line is cool and low, not white */
    "  c=mix(c,tc,clamp(line*TRACE,0.,1.));",
    "  o=vec4(c,1.);}"
  ].join("\n");

  function shader(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  function program(fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
  }
  var sim, ren;
  try {
    sim = program(SIM, ["F", "T", "A", "P0", "P1", "DIRV", "R", "AMT", "DEPTH", "RIM", "DRAG", "HOLD", "REC", "DIFF", "DT", "CLEAR", "GAPS", "NG", "DM", "DIRK", "DENK", "MEMK"]);
    ren = program(REN, ["WC", "WN", "MM", "MC", "MN", "F", "FR", "FT", "CAM", "L", "BG", "A", "MIX", "K", "MET", "HASM", "FK", "SHIFT", "REVEAL", "TRACE", "DARK", "RR"]);
  } catch (e) { fallback(e.message); return; }
  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var MAXTEX = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  function texture(img, unit) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    return t;
  }
  var blank = texture(null, 0);

  /* interaction field: two half-float targets, ping-pong */
  var field = null;
  function makeField(aspect) {
    if (field) { field.t.forEach(function (t) { gl.deleteTexture(t); }); field.f.forEach(function (f) { gl.deleteFramebuffer(f); }); }
    if (!floatOK) { field = null; return; }
    var long = small ? 1024 : 2048, w, h;
    if (aspect >= 1) { w = long; h = Math.round(long / aspect); } else { h = long; w = Math.round(long * aspect); }
    var t = [], f = [];
    for (var i = 0; i < 2; i++) {
      var tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { floatOK = null; root.classList.add("no-contact"); gl.bindFramebuffer(gl.FRAMEBUFFER, null); field = null; return; }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      t.push(tx); f.push(fb);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    field = { t: t, f: f, w: w, h: h, cur: 0 };
  }
  function clearField() {
    if (!field) return;
    field.f.forEach(function (fb) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ------------------------------------------------------------------ state */
  var S = {
    i: 0, work: null, params: null, tex: {}, ready: false,
    cam: { x: 0.5, y: 0.5, w: 1 }, target: { x: 0.5, y: 0.5, w: 1 },
    light: [-0.7, 0.7], lightT: [-0.7, 0.7],
    contact: null, lastActive: -1e9, raf: 0, last: 0, macroW: 0, texW: 1,
    stroke: null, strokes: [], inherit: null, boostUntil: 0, flatten: false
  };
  var preload = {};
  function suffix() { return small ? "-m" : ""; }
  function load(src) {
    if (preload[src]) return preload[src];
    preload[src] = new Promise(function (res, rej) { var im = new Image(); im.decoding = "async"; im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("load " + src)); }; im.src = src; });
    return preload[src];
  }
  function filesFor(w) {
    var s = suffix(), f = { WC: w.colour + s + ".jpg", WN: w.normal + s + ".jpg" };
    if (w.metal) f.MM = w.metal + s + ".jpg";
    if (w.macro) { f.MC = w.macro.colour + s + ".jpg"; f.MN = w.macro.normal + s + ".jpg"; }
    f.DM = "maps/" + w.key + "-response" + s + ".jpg";
    return f;
  }
  function paramsFor(w) {
    var p = {}, base = D.families[w.family], k;
    for (k in base) p[k] = base[k];
    if (w.tune) for (k in w.tune) p[k] = w.tune[k];
    return p;
  }
  var UNITS = { WC: 0, WN: 1, MM: 2, MC: 3, MN: 4, DM: 5 };

  function select(i, instant) {
    i = (i + D.works.length) % D.works.length;
    var w = D.works[i], token = {}; S.token = token;
    var carry = S.ready && !reduced ? takeCarry() : null;
    if (S.ready) { S.flatten = true; S.lastActive = performance.now(); kick(); }   /* the surface relaxes first */
    else root.classList.add("is-leaving");
    if (carry) drawCarry(carry, false); else showRidge(w);
    var files = filesFor(w), keys = Object.keys(files);
    var wait = new Promise(function (r) { setTimeout(r, instant || reduced || !S.ready ? 0 : 360); });
    Promise.all([wait].concat(keys.map(function (k) { return load(files[k]); }))).then(function (imgs) {
      if (S.token !== token) return;
      /* the flattened surface is kept as a still above the canvas while the next painting appears underneath */
      if (S.ready && !reduced) snapshot();
      /* dispose the previous painting's textures: only one painting lives on the GPU */
      Object.keys(S.tex).forEach(function (k) { gl.deleteTexture(S.tex[k]); }); S.tex = {};
      imgs.slice(1).forEach(function (img, j) { if (img.width > MAXTEX) throw new Error("texture too large"); S.tex[keys[j]] = texture(img, UNITS[keys[j]]); if (keys[j] === "WC") S.texW = img.width; if (keys[j] === "MC") S.macroW = img.width; });
      if (!w.macro) S.macroW = 0;
      S.i = i; S.work = w; S.params = paramsFor(w); S.ready = true; S.flatten = false;
      makeField(w.aspect);
      S.strokes = []; S.stroke = null; S.contact = null;
      if (carry) arrive(carry); else resetCamera(true);
      hud.n.textContent = (w.n < 10 ? "0" : "") + w.n;
      hud.meta.textContent = "Work " + w.n + (w.size ? " · " + w.size : "");
      hud.nav.forEach(function (b, j) { b.setAttribute("aria-current", j === i ? "true" : "false"); });
      canvas.setAttribute("aria-label", w.alt + " Interactive surface: scroll or pinch to move closer, press and drag to disturb the paint.");
      hud.live.textContent = "Work " + w.n + " of 8.";
      if (history.replaceState) history.replaceState(null, "", "#" + w.n);
      if (!arrived) setTimeout(arrive0, reduced ? 600 : 1500);
      requestAnimationFrame(function () { root.classList.remove("is-leaving"); root.classList.remove("show-snap"); if (carry) releaseCarry(); else hideRidge(); });
      kick();
      /* preload neighbours as images only (not on the GPU) */
      [i + 1, i - 1].forEach(function (j) { var n = D.works[(j + D.works.length) % D.works.length], ff = filesFor(n); Object.keys(ff).forEach(function (k) { load(ff[k]).catch(function () {}); }); });
    }).catch(function (e) { cancelAnimationFrame(S.raf); S.raf = 1; fallback(e.message); });
  }
  /* ------------------------------------------------------------------ the trace can travel
     Only the visitor's last gesture (if it ended within the last few seconds) crosses to the next work:
     its place, normalised to the canvas, and its shape in canvas units. It is pressed once, weakly,
     into the next surface, which reads it through its own direction and density, and lets it go fast. */
  function takeCarry() {
    var now = performance.now(), st = S.strokes[S.strokes.length - 1];
    if (!st || st.length < 2 || now - st[st.length - 1].t > 4000) return null;
    var A = S.work.aspect, cu = 0, cy = 0;
    st.forEach(function (q) { cu += q.u; cy += q.v / A; }); cu /= st.length; cy /= st.length;
    return { cu: cu, cv: cy * A, pts: st.map(function (q) { return { dx: q.u - cu, dy: q.v / A - cy }; }),
             r: st[st.length - 1].r, w: S.cam.w, from: S.work.n };
  }
  function arrive(c) {
    var A = S.work.aspect, cx = c.cu, cy = c.cv / A;
    S.target = clampCam({ x: cx, y: cy, w: c.w }); S.cam = { x: S.target.x, y: S.target.y, w: S.target.w };
    var pts = c.pts.map(function (q) { var x = Math.max(0, Math.min(1, cx + q.dx)), y = Math.max(0, Math.min(1 / A, cy + q.dy)); return { u: x, v: y * A }; });
    S.inherit = field ? { pts: pts, i: 0, t0: performance.now() + 120, dur: 650, r: c.r } : null;
    S.boostUntil = performance.now() + 2600;
    S.lastActive = performance.now();
    drawCarry({ pts: pts }, true);
  }
  function drawCarry(c, painting) {
    if (!hud.carry) return;
    var f = frame(), sc = f.W / S.cam.w, A = S.work.aspect, d = "";
    c.pts.forEach(function (q, j) {
      var u = painting ? q.u : c.cu + q.dx, y = painting ? q.v / A : c.cv / A + q.dy;
      d += (j ? "L" : "M") + (((u - S.cam.x) * sc + f.W / 2) / f.dpr).toFixed(1) + " " + (((y - S.cam.y) * sc + f.H / 2) / f.dpr).toFixed(1);
    });
    hud.carry.setAttribute("viewBox", "0 0 " + (f.W / f.dpr).toFixed(0) + " " + (f.H / f.dpr).toFixed(0));
    hud.carry.querySelector("path").setAttribute("d", d);
    root.classList.add("show-carry");
  }
  var snap = root.querySelector("[data-mf-snap]"), snapCtx = snap && snap.getContext("2d");
  function snapshot() {
    if (!snapCtx) return;
    draw();                                                                 /* read back in the same task as the draw */
    snap.width = canvas.width; snap.height = canvas.height; snapCtx.drawImage(canvas, 0, 0);
    snap.style.transition = "none"; root.classList.add("show-snap"); void snap.offsetWidth; snap.style.transition = "";
  }
  function releaseCarry() { setTimeout(function () { root.classList.remove("show-carry"); }, 700); }


  /* ridge index: the work's own traced ridgeline appears briefly while the next surface loads */
  var RIDGES = null;
  fetch("../../data/ridges.json").then(function (r) { return r.json(); }).then(function (r) { RIDGES = r; }).catch(function () {});
  function showRidge(w) {
    if (!hud.ridge) return;
    if (!RIDGES || !w.ridge || !RIDGES[w.ridge]) { hud.ridge.setAttribute("d", ""); return; }
    var c = RIDGES[w.ridge], n = c.y.length, lo = Math.min.apply(null, c.y), hi = Math.max.apply(null, c.y);
    hud.ridge.setAttribute("d", c.y.map(function (y, j) { return (j ? "L" : "M") + (1000 * j / (n - 1)).toFixed(1) + " " + (10 + 80 * (y - lo) / (hi - lo || 1)).toFixed(1); }).join(" "));
    root.classList.add("show-ridge");
  }
  function hideRidge() { setTimeout(function () { root.classList.remove("show-ridge"); }, reduced ? 0 : 500); }

  /* ------------------------------------------------------------------ camera */
  function frame() { return { W: canvas.width, H: canvas.height, dpr: S.dpr || 1 }; }
  function fitW() { var f = frame(); return Math.max(1, (f.W / f.H) / S.work.aspect) * 1.08; }
  function minW() {
    var f = frame(), finest = S.macroW ? S.macroW / S.work.macro.rect.w : S.texW;
    return Math.max(f.W / (finest * 2.4), 0.035);               /* sharpness floor: ≤ 2.4× device magnification */
  }
  function closeness(w) { var a = fitW(), b = minW(); return Math.max(0, Math.min(1, Math.log(a / w) / Math.log(a / b))); }
  function clampCam(c) {
    c.w = Math.max(minW(), Math.min(fitW(), c.w));
    var f = frame(), hw = c.w / 2, hh = c.w * f.H / f.W / 2, ph = 1 / S.work.aspect;
    c.x = hw >= 0.5 ? 0.5 : Math.max(hw, Math.min(1 - hw, c.x));
    c.y = hh >= ph / 2 ? ph / 2 : Math.max(hh, Math.min(ph - hh, c.y));
    return c;
  }
  function resetCamera(snap) {
    S.target = clampCam({ x: 0.5, y: 0.5 / S.work.aspect, w: fitW() });
    if (snap) S.cam = { x: S.target.x, y: S.target.y, w: S.target.w };
  }
  function screenToPainting(cx, cy) {
    var r = canvas.getBoundingClientRect(), f = frame(), sc = f.W / S.cam.w;
    var px = (cx - r.left) * f.dpr, py = (cy - r.top) * f.dpr;
    var x = S.cam.x + (px - f.W / 2) / sc, y = S.cam.y + (py - f.H / 2) / sc;
    return { x: x, y: y, u: x, v: y * S.work.aspect };
  }
  function zoomAt(cx, cy, factor) {
    var before = screenToPainting(cx, cy), t = S.target;
    var nw = Math.max(minW(), Math.min(fitW(), t.w * factor)), k = nw / t.w;
    t.x = before.x + (t.x - before.x) * k; t.y = before.y + (t.y - before.y) * k; t.w = nw;
    clampCam(t); kick();
  }

  /* ------------------------------------------------------------------ input */
  var pointers = {}, pinch = null, pan = null;
  function setLight(cx, cy) {
    var r = canvas.getBoundingClientRect(), x = ((cx - r.left) / r.width - 0.5) * 2, y = -((cy - r.top) / r.height - 0.5) * 2;
    var len = Math.hypot(x, y), m = len < 1e-3 ? 0 : Math.max(0.7, Math.min(1.2, len)) / len;
    S.lightT = len < 1e-3 ? [-0.7, 0.7] : [x * m, y * m];          /* always raking, even with the pointer at the centre */
    kick();
  }
  function contactAllowed() { return field && S.ready && closeness(S.cam.w) > 0.55; }
  function beginContact(e) {
    var p = screenToPainting(e.clientX, e.clientY);
    S.contact = { id: e.pointerId, p0: p, p1: p, t: performance.now(), pressure: e.pressure && e.pressure !== 0.5 ? e.pressure : null, v: 0, dur: 0 };
    S.stroke = []; S.strokes.push(S.stroke); S.boostUntil = 0; S.inherit = null;
    root.classList.add("is-touching"); touched = true; kick();
  }
  canvas.addEventListener("pointerdown", function (e) {
    canvas.setPointerCapture(e.pointerId); pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) { S.contact = null; pan = null; var a = pointers[ids[0]], b = pointers[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; }
    setLight(e.clientX, e.clientY);
    if (contactAllowed()) beginContact(e);
    else { pan = { x: e.clientX, y: e.clientY, cx: S.target.x, cy: S.target.y }; refuse(); }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (pointers[e.pointerId]) pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (pinch && ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.d / Math.max(d, 1)); pinch.d = d; return;
    }
    setLight(e.clientX, e.clientY);
    if (S.contact && S.contact.id === e.pointerId) {
      var p = screenToPainting(e.clientX, e.clientY);
      S.contact.p1 = p; if (e.pressure && e.pressure !== 0.5) S.contact.pressure = e.pressure;
    } else if (pan) {
      var f = frame(), sc = f.W / S.target.w;
      S.target.x = pan.cx - (e.clientX - pan.x) * f.dpr / sc; S.target.y = pan.cy - (e.clientY - pan.y) * f.dpr / sc; clampCam(S.target); kick();
    }
  });
  function end(e) {
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    if (S.contact && S.contact.id === e.pointerId) { S.contact = null; root.classList.remove("is-touching"); }
    pan = null; kick();
  }
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && !S.contact) { S.lightT = [-0.7, 0.7]; kick(); } });
  canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Math.exp(dy * 0.0016));
  }, { passive: false });
  canvas.addEventListener("dblclick", function (e) { zoomAt(e.clientX, e.clientY, 0.4); });

  window.addEventListener("keydown", function (e) {
    if (fbOn) return;
    if (e.target.closest && e.target.closest("a, button") && (e.key === "Enter" || e.key === " ")) return;
    var k = e.key;
    if (/^[1-8]$/.test(k)) { select(+k - 1); return; }
    if (k === "ArrowRight") { select(S.i + 1); e.preventDefault(); return; }
    if (k === "ArrowLeft") { select(S.i - 1); e.preventDefault(); return; }
    if (k === "r" || k === "R") { reset(); return; }
    var r = canvas.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (k === "+" || k === "=") { zoomAt(cx, cy, 0.7); return; }
    if (k === "-" || k === "_") { zoomAt(cx, cy, 1 / 0.7); return; }
    if (k === " " && !e.repeat) {
      e.preventDefault();
      if (contactAllowed()) { beginContact({ clientX: cx, clientY: cy, pointerId: "key", pressure: 0 }); }
      else zoomAt(cx, cy, 0.5);
    }
  });
  window.addEventListener("keyup", function (e) { if (e.key === " " && S.contact && S.contact.id === "key") { S.contact = null; root.classList.remove("is-touching"); kick(); } });
  function reset() { clearField(); S.inherit = null; resetCamera(false); kick(); }

  /* ------------------------------------------------------------------ hints
     The interface teaches itself once: move closer, then touch. After the first contact it says nothing. */
  var hintState = null, touched = false;
  function hint(state) {
    if (state === hintState) return; hintState = state;
    hud.hint.textContent = { far: "Move closer", closer: "Closer", touch: "Touch the surface", nocontact: "Light and distance only on this device" }[state] || "";
    root.classList.toggle("has-hint", !!hud.hint.textContent);
  }
  function hintFor(cl) { return !field ? "nocontact" : touched ? "" : cl > 0.55 ? "touch" : "far"; }

  /* ------------------------------------------------------------------ loop */
  function kick() { if (!S.raf) { S.last = performance.now(); S.raf = requestAnimationFrame(tick); } }
  function tick(now) {
    S.raf = 0;
    if (!S.ready) return;
    var dt = Math.min(0.05, (now - S.last) / 1000 || 0.016); S.last = now;
    var e = reduced ? 1 : 1 - Math.pow(0.0008, dt);                         /* camera and light ease */
    var c = S.cam, t = S.target, moving = false;
    c.x += (t.x - c.x) * e; c.y += (t.y - c.y) * e; c.w *= Math.pow(t.w / c.w, e);
    if (Math.abs(t.x - c.x) + Math.abs(t.y - c.y) > 1e-5 || Math.abs(t.w / c.w - 1) > 1e-4) moving = true;
    var le = reduced ? 1 : 1 - Math.pow(0.002, dt);
    S.light[0] += (S.lightT[0] - S.light[0]) * le; S.light[1] += (S.lightT[1] - S.light[1]) * le;
    if (Math.abs(S.lightT[0] - S.light[0]) + Math.abs(S.lightT[1] - S.light[1]) > 1e-3) moving = true;
    var simming = field && (S.contact || S.inherit || S.flatten || now - S.lastActive < (S.params.hold + 7 / S.params.recovery) * 1000);
    if (simming) step(dt, now);
    draw();
    var cl = closeness(c.w);
    root.classList.toggle("is-close", cl > 0.55);
    hint(hintFor(cl)); cursorState(cl);
    if (moving || simming) S.raf = requestAnimationFrame(tick);
  }
  function step(dt, now) {
    var p = S.params, u = sim.u, ct = S.contact, amt = 0, dir = [0, 0], p0 = [0, 0], p1 = [0, 0], r = 0, memk = 1;
    if (ct) {
      var dx = ct.p1.u - ct.p0.u, dy = (ct.p1.v - ct.p0.v) / S.work.aspect, dist = Math.hypot(dx, dy);
      var v = dist / dt; ct.v += (v - ct.v) * 0.3; ct.dur += dt;
      var sp = Math.min(1, ct.v / Math.max(S.cam.w, 1e-3) / 2.5);          /* speed relative to the view: a "fast stroke" at any distance */
      var press = ct.pressure != null ? 0.4 + ct.pressure * 1.2 : Math.min(1, 0.45 + ct.dur * 0.9);   /* pen pressure, or time held */
      r = p.radius * S.cam.w * (1 + p.speed * sp * 0.8);
      var travel = Math.min(3, dist / Math.max(r, 1e-6));                 /* stroke length this frame, in brush radii */
      amt = press * (dt * 2.2 + travel * 0.55 * (1 + p.speed * sp * 0.5)) * Math.min(1, (closeness(S.cam.w) - 0.55) / 0.2 + 0.25);
      p0 = [ct.p0.u, ct.p0.v]; p1 = [ct.p1.u, ct.p1.v];
      var dl = Math.max(dist, 1e-9); dir = dist > 1e-6 ? [dx / dl * 0.004 * (0.3 + sp), dy * S.work.aspect / dl * 0.004 * (0.3 + sp)] : [0, 0];
      ct.p0 = ct.p1; S.lastActive = now;
      var last = S.stroke[S.stroke.length - 1];
      if (!last || Math.hypot(p1[0] - last.u, (p1[1] - last.v) / S.work.aspect) > r * 0.25) S.stroke.push({ u: p1[0], v: p1[1], t: now, r: r });
    } else if (S.inherit) {
      /* the last gesture from the previous work, pressed again into this one: same shape, weaker, brief */
      var I = S.inherit, k = Math.min(1, (now - I.t0) / I.dur), j = Math.round(k * (I.pts.length - 1));
      if (j > I.i) {
        var A0 = I.pts[I.i], A1 = I.pts[j]; r = I.r;
        var ddx = A1.u - A0.u, ddy = (A1.v - A0.v) / S.work.aspect, dd = Math.hypot(ddx, ddy);
        amt = 0.85 * (dt * 1.2 + Math.min(3, dd / r) * 0.55); memk = 0.4;
        p0 = [A0.u, A0.v]; p1 = [A1.u, A1.v];
        dir = dd > 1e-6 ? [ddx / dd * 0.003, ddy * S.work.aspect / dd * 0.003] : [0, 0];
        I.i = j;
      }
      S.lastActive = now;
      if (k >= 1) S.inherit = null;
    }
    var src = field.cur, dst = 1 - src;
    gl.useProgram(sim.p); gl.bindFramebuffer(gl.FRAMEBUFFER, field.f[dst]); gl.viewport(0, 0, field.w, field.h);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, field.t[src]); gl.uniform1i(u.F, 7);
    gl.uniform2f(u.T, 1 / field.w, 1 / field.h); gl.uniform1f(u.A, S.work.aspect);
    gl.uniform2f(u.P0, p0[0], p0[1]); gl.uniform2f(u.P1, p1[0], p1[1]); gl.uniform2f(u.DIRV, dir[0], dir[1]);
    gl.uniform1f(u.R, Math.max(r, 1e-4)); gl.uniform1f(u.AMT, amt);
    gl.uniform1f(u.DEPTH, p.depth); gl.uniform1f(u.RIM, p.rim); gl.uniform1f(u.DRAG, p.drag);
    gl.uniform1f(u.HOLD, p.hold); gl.uniform1f(u.REC, p.recovery * (S.flatten ? 9 : now < S.boostUntil ? 4 : 1)); gl.uniform1f(u.DIFF, p.diffuse); gl.uniform1f(u.DT, dt); gl.uniform1f(u.CLEAR, 0);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, S.tex.DM || blank); gl.uniform1i(u.DM, 5);
    gl.uniform1f(u.DIRK, p.direction || 0); gl.uniform1f(u.DENK, p.density || 0); gl.uniform1f(u.MEMK, memk);
    var g = S.work.gaps || [];
    gl.uniform4f(u.GAPS, g[0] ? g[0][0] : 0, g[0] ? g[0][1] : 0, g[1] ? g[1][0] : 0, g[1] ? g[1][1] : 0); gl.uniform1f(u.NG, g.length);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); field.cur = dst;
  }
  function draw() {
    var p = S.params, u = ren.u, f = frame(), w = S.work;
    gl.useProgram(ren.p); gl.viewport(0, 0, f.W, f.H);
    Object.keys(UNITS).forEach(function (k) { if (!u[k]) return; gl.activeTexture(gl.TEXTURE0 + UNITS[k]); gl.bindTexture(gl.TEXTURE_2D, S.tex[k] || blank); gl.uniform1i(u[k], UNITS[k]); });
    gl.activeTexture(gl.TEXTURE7);
    if (field) { gl.bindTexture(gl.TEXTURE_2D, field.t[field.cur]); gl.uniform2f(u.FT, 1 / field.w, 1 / field.h); }
    else { gl.bindTexture(gl.TEXTURE_2D, null); gl.uniform2f(u.FT, 0.001, 0.001); }
    gl.uniform1i(u.F, 7);
    var sc = f.W / S.cam.w;
    gl.uniform2f(u.FR, f.W, f.H); gl.uniform3f(u.CAM, S.cam.x, S.cam.y, sc); gl.uniform1f(u.A, w.aspect);
    gl.uniform3f(u.L, S.light[0], S.light[1], 0.5); gl.uniform3f(u.BG, 0.098, 0.09, 0.078);
    gl.uniform1f(u.K, p.relief); gl.uniform1f(u.MET, w.metal ? 1 : 0); gl.uniform1f(u.FK, p.field * 2.4 * (field ? field.w / 1024 : 1));
    gl.uniform1f(u.SHIFT, 1); gl.uniform1f(u.REVEAL, p.reveal); gl.uniform1f(u.TRACE, p.trace); gl.uniform1f(u.DARK, w.family === "reveal" ? 1 : 0);
    gl.uniform1f(u.HASM, w.macro ? 1 : 0);
    if (w.macro) { var r = w.macro.rect; gl.uniform4f(u.RR, r.x, r.y, r.w, r.h); gl.uniform1f(u.MIX, Math.max(0, Math.min(1, (sc / S.texW - 0.75) / 0.5))); }
    else gl.uniform1f(u.MIX, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function resize() {
    var r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    S.dpr = d; canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    if (S.ready) { clampCam(S.target); clampCam(S.cam); kick(); }
  }
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); S.ready = false; fallback("WebGL context lost"); });

  /* ------------------------------------------------------------------ chrome */
  hud.nav.forEach(function (b, j) { b.addEventListener("click", function () { select(j); }); });
  var moreBtn = root.querySelector(".mf-more-btn"), more = root.querySelector(".mf-more");
  function setMore(open) { more.hidden = !open; moreBtn.setAttribute("aria-expanded", open ? "true" : "false"); }
  if (moreBtn) {
    moreBtn.addEventListener("click", function () { setMore(more.hidden); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" && !more.hidden) { setMore(false); moreBtn.focus(); } });
  }
  var resetBtn = root.querySelector("[data-mf-reset]"); if (resetBtn) resetBtn.addEventListener("click", reset);
  var save = root.querySelector("[data-mf-save]");
  if (save) save.addEventListener("click", function () {
    draw();                                                                /* read back in the same task as the draw */
    canvas.toBlob(function (b) {
      if (!b) return; var a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = "the-mountain-field-work-" + S.work.n + ".png"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }, "image/png");
  });

  /* ------------------------------------------------------------------ arrival: title, one line, then the painting */
  var intro = root.querySelector("[data-mf-intro]"), arrived = false;
  function arrive0() { if (arrived) return; arrived = true; root.classList.remove("is-arriving"); }
  if (intro) {
    root.classList.add("is-arriving");
    ["wheel", "pointerdown", "keydown", "touchstart"].forEach(function (t) { window.addEventListener(t, arrive0, { passive: true, once: true }); });
  }

  /* ------------------------------------------------------------------ cursor
     far: a small point · close: a ring the size of the contact · pressing: it sinks into the trace ·
     over the gap between triptych panels: the ring breaks, because there is nothing to touch */
  var cur = root.querySelector("[data-mf-cursor]"), curXY = null;
  function inGap(u) { return (S.work.gaps || []).some(function (g) { return u > g[0] && u < g[1]; }); }
  function cursorState(cl) {
    if (!cur || !curXY || !S.ready) return;
    var close = field && cl > 0.55, r = S.params.radius * canvas.getBoundingClientRect().width * 0.9;
    cur.style.transform = "translate(" + curXY[0] + "px," + curXY[1] + "px)";
    cur.style.setProperty("--d", (close ? Math.max(14, 2 * r) : 6).toFixed(1) + "px");
    var u = screenToPainting(curXY[0], curXY[1]).u;
    cur.classList.toggle("is-close", !!close);
    cur.classList.toggle("is-gap", !!close && inGap(u));
    cur.classList.toggle("is-press", !!S.contact);
  }
  function refuse() { if (!cur) return; cur.classList.remove("is-refuse"); void cur.offsetWidth; cur.classList.add("is-refuse"); }
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    root.classList.add("has-cursor"); curXY = [e.clientX, e.clientY]; cursorState(closeness(S.cam.w));
  });
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") root.classList.remove("has-cursor"); });

  /* test hooks for automated QA only (no effect on visitors) */
  window.__mf = { S: S, select: select, zoomAt: zoomAt,
    dump: function (n) { if (!field) return null; gl.bindFramebuffer(gl.FRAMEBUFFER, field.f[field.cur]);
      var b = new Float32Array(field.w * field.h * 4); gl.readPixels(0, 0, field.w, field.h, gl.RGBA, gl.FLOAT, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var f = frame(), sc = f.W / S.cam.w, A = S.work.aspect, out = [], m = Math.round(n * f.H / f.W);
      for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
        var x = S.cam.x + ((i + .5) / n - .5) * f.W / sc, y = S.cam.y + ((j + .5) / m - .5) * f.H / sc, v = y * A;
        var px = Math.min(field.w - 1, Math.max(0, Math.floor(x * field.w))), py = Math.min(field.h - 1, Math.max(0, Math.floor((1 - v) * field.h)));
        out.push(b[(py * field.w + px) * 4]);
      }
      return { n: n, m: m, h: out, cam: S.cam, W: f.W, H: f.H, A: A }; },
    look: function (u, v, c) { var a = fitW(), b = minW(); S.target = clampCam({ x: u, y: v / S.work.aspect, w: a * Math.pow(b / a, c) }); S.cam = { x: S.target.x, y: S.target.y, w: S.target.w }; kick(); }, closeness: function () { return closeness(S.cam.w); }, reset: reset,
    probe: function () { if (!field) return null; gl.bindFramebuffer(gl.FRAMEBUFFER, field.f[field.cur]);
      var b = new Float32Array(field.w * field.h * 4); gl.readPixels(0, 0, field.w, field.h, gl.RGBA, gl.FLOAT, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var mn = 0, mx = 0, w = 0, n = 0; for (var i = 0; i < b.length; i += 4) { if (b[i] < mn) mn = b[i]; if (b[i] > mx) mx = b[i]; if (b[i + 3] > w) w = b[i + 3]; if (Math.abs(b[i]) > .05) n++; }
      return { min: mn, max: mx, mem: w, area: n / (field.w * field.h), fw: field.w, R: S.params.radius * S.cam.w, camw: S.cam.w }; } };

  resize();
  var start = parseInt((location.hash || "").slice(1), 10);
  select(start >= 1 && start <= 8 ? start - 1 : 3, true);                 /* the white/gold surface first */
})();
