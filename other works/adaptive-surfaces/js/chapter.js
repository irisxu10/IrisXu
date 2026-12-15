/* ==========================================================================
   SPECIES CHAPTER — one controller for all five denominations (LOCK).
   Only AS.chapter[id], AS.habitats[id] and the note's artwork change.
   --------------------------------------------------------------------------
   Scroll = change of observational scale, not camera travel:
     FIELD        the habitat at landscape scale
     APPROACH     closer; material resolves
     SURFACE      the biological surface emerges inside the same line field
     BEHAVIOUR    the surface answers contact (grip / deflect / channel / shift / shed)
     TRANSLATION  a printing pass: habitat → contour → engraved guilloché
     SPECIMEN     the press reveals Iris's final banknote
     INSPECTION   LOOK · SURFACE · TILT · LIGHT · FRONT / BACK

   Rendering happens only when something changes (scroll, pointer, an
   inspection transition, a few seconds of ambient habitat motion) and only
   while the chapter is on screen.
   ========================================================================== */

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(hover: none)').matches;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const REP = { field: 0.05, approach: 0.21, surface: 0.37, behaviour: 0.5, translation: 0.72, specimen: 0.895, inspect: 0.95 };
  const AMBIENT_MS = 9000, AMBIENT_FPS = 24;

  AS.inspectEscapes = [];
  AS.stops = AS.stops || [];

  function template(note, C) {
    const L = AS.inspect.labels;
    return `
      <div class="stage">
        <canvas class="stage__field" role="img" aria-label="${C.alt}"></canvas>
        <header class="stage__title">
          <p class="stage__value">${note.value}</p>
          <h2 class="stage__species">${note.species}</h2>
          <p class="stage__phrase">${note.phrase}</p>
          <p class="stage__sentence">${note.sentence}</p>
        </header>
        <div class="stage__phase" aria-live="polite">
          <span class="spec stage__phase-label"></span>
          <p class="narrative stage__phase-text"></p>
        </div>
        <p class="spec stage__hint"></p>
        <div class="specimen">
          <div class="note">
            <div class="note__face note__front"><img alt="${note.value} ${note.species}, front — Iris’s final banknote artwork" decoding="async" draggable="false"></div>
            <div class="note__face note__back"><img alt="${note.value} ${note.species}, back — Iris’s final banknote artwork" decoding="async" draggable="false"></div>
            <div class="note__glow"></div>
            <div class="note__wm"></div>
            <div class="note__thread"></div>
            <div class="note__sheen"></div>
            <div class="note__glints"></div>
          </div>
          <div class="loupe" aria-hidden="true"></div>
          <span class="feature-label feature-label--thread">${L.thread}</span>
          <span class="feature-label feature-label--watermark">${L.watermark}</span>
          <span class="feature-label feature-label--windows">${L.windows}</span>
          <span class="feature-label feature-label--tactile">${L.tactile}</span>
        </div>
        <p class="spec specimen-meta"><span>${note.value}</span><span>${note.species}</span><b>${note.phrase}</b></p>
        <div class="inspect" role="group" aria-label="Inspect the ${note.value} ${note.species} note">
          <div class="inspect__modes"></div>
          <p class="inspect__note" aria-live="polite"></p>
          <div class="inspect__details" role="group" aria-label="Surface details"></div>
          <label class="inspect__tilt spec"><span>Tilt</span><input type="range" min="-100" max="100" value="0" step="1" aria-label="Tilt angle"></label>
        </div>
      </div>`;
  }

  AS.mountChapter = function (ID) {
    const sec = document.getElementById(ID);
    if (!sec) return;
    const note = AS.note(ID), HAB = AS.habitats[ID];
    const C = Object.assign({ alt: '' }, AS.chapter[ID]);
    const FT = note.features;
    C.alt = `Engraved lines describe the ${note.species.toLowerCase()}’s habitat; closer, its surface emerges, the lines are measured and engraved, and a printing pass reveals the ${note.value} banknote.`;
    sec.innerHTML = template(note, C);
    sec.style.setProperty('--len', AS.chapter.length);
    sec.style.setProperty('--hue', `rgb(${HAB.palette.engravedA.join(',')})`);
    sec.style.setProperty('--ground', HAB.palette.ground);

    const q = (s) => sec.querySelector(s);
    const stage = q('.stage'), canvas = q('.stage__field');
    const field = AS.Field(canvas, HAB);
    const contacts = AS.Contacts({ radius: field.gap * 4, attach: HAB.attach, release: HAB.release });
    const phases = C.phases;
    const phaseIndex = (p) => { let k = 0; phases.forEach((ph, i) => { if (p >= ph.at) k = i; }); return k; };

    /* ---------- the state of the chapter at progress p */
    const F = HAB.focus;
    const CAM = [
      [0.00, F.u - 0.12, 0.5, 1.0], [0.10, F.u - 0.11, 0.51, 1.06], [0.29, F.u, F.v, 3.3], [0.43, F.u, F.v, 3.6],
      [0.56, F.u, F.v, 3.6], [0.75, F.u, F.v, 2.3], [1.00, F.u, F.v, 2.3],
    ];
    const baseS = (fld) => Math.max(fld.w, fld.h * 1.35) / 1.3;
    function camAt(p, fld) {
      let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
      const a = CAM[i], b = CAM[i + 1];
      let t = clamp01((p - a[0]) / (b[0] - a[0])); t = t * t * (3 - 2 * t);
      return { u: lerp(a[1], b[1], t), v: lerp(a[2], b[2], t), S: baseS(fld) * Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), t)) };
    }
    function stateAt(p, fld) {
      const cam = camAt(p, fld);
      const act = sstep(0.45, 0.54, p) * (1 - sstep(0.6, 0.7, p));
      const auto = act > 0 ? HAB.surface.anchors().map(([u, v, r]) => {
        const [x, y] = fld.toScreen(u, v, cam);
        return r ? { x, y, s: act * 0.9, r: r * cam.S, hollow: true } : { x, y, s: act * 0.9 };
      }) : [];
      const L = HAB.light, z = cam.S / baseS(fld);
      const lk = clamp01((z - 1) / 2.3), CL = HAB.closeLight || L;
      const lamp = { u: lerp(L.u, CL.u, lk), v: lerp(L.v, CL.v, lk), r: lerp(L.r, CL.r, lk), k: lerp(L.k, CL.k, lk) };
      return {
        cam, lamp,
        foot: sstep(0.27, 0.4, p),
        contacts: auto,
        chroma: 0.3 + 0.7 * act,
        front: p < 0.565 ? null : lerp(-0.05, 1.32, clamp01((p - 0.57) / 0.2)),
        paper: clamp01((p - 0.79) / 0.085),
        outside: 1 - 0.86 * sstep(0.86, 0.93, p),      // the habitat stays until the note is printed
      };
    }

    /* ---------- the note: Iris's final artwork, front and back */
    const specimen = q('.specimen'), noteEl = q('.note');
    const imgF = q('.note__front img'), imgB = q('.note__back img');
    const sizes = '(max-width: 700px) 90vw, 58vw';
    function loadArt() {
      if (imgF.src) return;
      [[imgF, note.art.front], [imgB, note.art.back]].forEach(([im, a]) => {
        im.sizes = sizes;
        im.srcset = `${a.mid} 960w, ${a.full} 1600w`;
        im.src = a.full;
      });
    }
    new IntersectionObserver(([en]) => { if (en.isIntersecting) loadArt(); }, { rootMargin: '150% 0px' }).observe(sec);

    // features, measured on the artwork (front) and mirrored for the back
    const WM = FT.watermark, TX = FT.thread.x;
    const pct = (v) => `${v}%`;
    function placeFeatures(back) {
      const wx = back ? 100 - WM.x - WM.w : WM.x, tx = back ? 100 - TX : TX;
      specimen.style.setProperty('--wx', pct(wx)); specimen.style.setProperty('--wy', pct(WM.y));
      specimen.style.setProperty('--ww', pct(WM.w)); specimen.style.setProperty('--wh', pct(WM.h));
      specimen.style.setProperty('--tx', pct(tx));
      specimen.style.setProperty('--tlx', pct(FT.tactile.reduce((m, t) => Math.min(m, t.x), 100)));
    }
    placeFeatures(false);
    const glints = q('.note__glints');
    FT.windows.forEach(([y0, y1]) => {
      const g = document.createElement('span');
      g.className = 'glint glint--window';
      g.dataset.x = TX / 100;
      Object.assign(g.style, { left: `${TX - 1.6}%`, width: '3.2%', top: `${y0}%`, height: `${y1 - y0}%` });
      glints.appendChild(g);
    });
    FT.tactile.forEach((t) => {
      const g = document.createElement('span');
      g.className = 'glint glint--tactile';
      g.dataset.x = t.x / 100;
      Object.assign(g.style, { left: `${t.x}%`, top: `${t.y}%` });
      glints.appendChild(g);
    });

    function layout() {
      field.resize();
      const r = field.rect;
      stage.style.setProperty('--nx', r.x + 'px');
      stage.style.setProperty('--ny', r.y + 'px');
      stage.style.setProperty('--nw', r.w + 'px');
      stage.style.setProperty('--nh', r.h + 'px');
      contacts.clear();
    }

    /* ---------- inspection */
    const ins = { mode: 'look', light: 0, lightT: 0, lx: null, ly: null, turn: 0, turnFrom: 0, turnTo: 0, turnT0: 0, tilt: 0, lp: { x: FT.eye.x, y: FT.eye.y } };
    const modesEl = q('.inspect__modes'), noteText = q('.inspect__note'), tiltRange = q('.inspect__tilt input');
    const details = q('.inspect__details'), loupe = q('.loupe');
    const modeBtns = {};
    AS.inspect.modes.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mode';
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<i>${m.key}</i>${m.label}`;
      b.addEventListener('click', () => choose(m.id));
      modesEl.appendChild(b);
      modeBtns[m.id] = b;
    });

    // SURFACE: details on the real artwork (front), reachable by keyboard
    const L = AS.inspect.labels;
    const spots = [
      { label: L.eye, ...FT.eye },
      { label: FT.skin.label, x: FT.skin.x, y: FT.skin.y },
      { label: 'Thread window', x: TX, y: (FT.windows[1][0] + FT.windows[1][1]) / 2 },
      { label: L.tactile, x: FT.tactile[0].x, y: FT.tactile[0].y + (FT.tactile.length > 1 ? 4 : 0) },
      { label: L.watermark, x: WM.x + WM.w / 2, y: WM.y + WM.h / 2 },
    ];
    const spotBtns = spots.map((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'detail-btn';
      b.textContent = s.label;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { if (ins.turnTo > 1) return; setLoupe(s.x, s.y); spotBtns.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); invalidate(); });
      details.appendChild(b);
      return b;
    });

    function setLoupe(xp, yp) {
      ins.lp = { x: Math.max(0, Math.min(100, xp)), y: Math.max(0, Math.min(100, yp)) };
      const r = field.rect, Z = 2.1;
      const face = ins.turnTo > 1 ? note.art.back.master : note.art.front.master;
      loupe.style.backgroundImage = `url("${face}")`;
      loupe.style.left = `${ins.lp.x}%`; loupe.style.top = `${ins.lp.y}%`;
      const D = loupe.offsetWidth || 180;
      loupe.style.backgroundSize = `${r.w * Z}px ${r.h * Z}px`;
      loupe.style.backgroundPosition = `${-(ins.lp.x / 100) * r.w * Z + D / 2}px ${-(ins.lp.y / 100) * r.h * Z + D / 2}px`;
    }

    function describe() {
      const m = AS.inspect.modes.find((x) => x.id === ins.mode);
      let t = m ? m.note : '';
      if (ins.mode === 'turn') t = `${ins.turnTo > 1 ? L.back : L.front} — ${t}`;
      if (ins.mode === 'light' && !ins.lightT && !coarse) t += ` ${AS.inspect.holdKey}`;
      noteText.textContent = t;
    }

    function choose(id) {
      if (id === 'turn') {
        ins.turnFrom = ins.turn;
        ins.turnTo = ins.turnTo > 1 ? 0 : Math.PI;
        ins.turnT0 = performance.now();
        placeFeatures(ins.turnTo > 1);
      }
      if (id === 'light' && ins.mode === 'light') ins.lightT = ins.lightT ? 0 : 1;
      else if (id !== 'light') ins.lightT = 0;
      if (id === 'surface') { setLoupe(ins.lp.x, ins.lp.y); }
      ins.mode = id;
      stage.dataset.mode = id;
      Object.entries(modeBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === id)));
      describe();
      invalidate();
    }
    stage.dataset.mode = 'look';
    modeBtns.look.setAttribute('aria-pressed', 'true');
    describe();

    function setTilt(v) {
      ins.tilt = Math.max(-1, Math.min(1, v));
      tiltRange.value = Math.round(ins.tilt * 100);
      const pos = (ins.tilt + 1) / 2;                       // where the glancing light falls (0–1 of the width)
      stage.style.setProperty('--tilt', pos.toFixed(3));
      glints.querySelectorAll('.glint').forEach((g) => {
        const d = (parseFloat(g.dataset.x) - (0.08 + pos * 0.9)) / 0.16;
        g.style.opacity = Math.exp(-d * d).toFixed(3);
      });
    }
    setTilt(0);
    tiltRange.addEventListener('input', () => { setTilt(tiltRange.value / 100); });

    const isActive = () => stage.classList.contains('is-inspect');
    AS.inspectEscapes.push(() => {
      if (!isActive() || (ins.mode === 'look' && !ins.lightT && ins.turnTo < 1)) return false;
      if (ins.turnTo > 1) choose('turn');
      choose('look');
      return true;
    });
    document.addEventListener('keydown', (e) => {
      if (!isActive() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches('input') && e.key !== 'Escape') return;
      const m = AS.inspect.modes.find((x) => x.key === e.key);
      if (m) { e.preventDefault(); choose(m.id); }
    });
    // TILT: ← → move the light (PageUp / PageDown still navigate)
    document.addEventListener('keydown', (e) => {
      if (!isActive() || ins.mode !== 'tilt') return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.target.matches('input')) { e.stopImmediatePropagation(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      setTilt(ins.tilt + (e.key === 'ArrowRight' ? 0.25 : -0.25));
    }, true);

    /* ---------- pointer: contact in the habitat, inspection on the note */
    const R = () => field.rect;
    const inNote = (x, y) => { const r = R(); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; };
    let down = false, lastInput = 0;
    function onPoint(e, isDown) {
      const rc = canvas.getBoundingClientRect();
      const x = e.clientX - rc.left, y = e.clientY - rc.top;
      lastInput = performance.now();
      if (!isActive()) {
        if (curP < 0.66 && (e.pointerType === 'mouse' || down)) contacts.touch(x, y);
      } else if (ins.mode === 'surface') {
        if (inNote(x, y) && (e.pointerType === 'mouse' || down)) {
          const r = R(); setLoupe(((x - r.x) / r.w) * 100, ((y - r.y) / r.h) * 100);
          spotBtns.forEach((o) => o.setAttribute('aria-pressed', 'false'));
        }
      } else if (ins.mode === 'light') {
        ins.lx = x; ins.ly = y;
        if (isDown && inNote(x, y)) ins.lightT = 1;
      } else if (ins.mode === 'tilt' && (down || e.pointerType === 'mouse') && inNote(x, y)) {
        const r = R(); setTilt(((x - r.x) / r.w) * 2 - 1);
      } else if (ins.mode === 'turn' && isDown && inNote(x, y)) {
        choose('turn');
      }
      invalidate();
    }
    const onSurface = (e) => !e.target.closest('.inspect, .nav, a, button, input');
    stage.addEventListener('pointermove', (e) => { if (onSurface(e)) onPoint(e, false); });
    stage.addEventListener('pointerdown', (e) => { if (onSurface(e)) { down = true; onPoint(e, true); } });
    let lightToggled = false;
    modeBtns.light.addEventListener('click', () => { lightToggled = !!ins.lightT; });
    const up = () => {
      down = false; contacts.lift();
      if (ins.mode === 'light' && ins.lightT && !lightToggled) ins.lightT = 0;
      invalidate();
    };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => stage.addEventListener(t, up));

    /* ---------- the loop: runs only while something changes */
    let raf = 0, timer = 0, active = false, curP = 0, phaseK = -1, last = 0, clock = 0, paperShown = -1;
    const phaseLabel = q('.stage__phase-label'), phaseText = q('.stage__phase-text'), hint = q('.stage__hint');
    hint.textContent = coarse ? C.hint.touch : C.hint.pointer;
    phaseLabel.classList.add('pass'); phaseText.classList.add('pass');

    function progress() {
      const r = sec.getBoundingClientRect();
      const total = sec.offsetHeight - window.innerHeight;
      return clamp01(-r.top / Math.max(1, total));
    }

    function setPhase(k) {
      if (k === phaseK) return;
      phaseK = k;
      const ph = phases[k];
      [phaseLabel, phaseText].forEach((el) => el.classList.remove('is-printed'));
      phaseLabel.textContent = `${String(k + 1).padStart(2, '0')} · ${ph.label}`;
      phaseText.innerHTML = ph.text;
      if (reduce) { [phaseLabel, phaseText].forEach((el) => el.classList.add('is-printed')); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => {
        phaseLabel.classList.add('is-printed');
        setTimeout(() => phaseText.classList.add('is-printed'), 260);
      }));
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(64, now - (last || now)); last = now;
      let p = progress();
      if (reduce) p = REP[phases[phaseIndex(p)].id];
      curP = p;
      setPhase(phaseIndex(p));

      const st = stateAt(p, field);
      const inspecting = p >= 0.9;
      stage.classList.toggle('is-title', p < 0.1);
      stage.classList.toggle('is-specimen', st.paper >= 1);
      stage.classList.toggle('is-printing', st.paper > 0);
      stage.classList.toggle('is-inspect', inspecting);
      stage.classList.toggle('is-behaviour', p >= 0.43 && p < 0.565);
      if (!inspecting && (ins.mode !== 'look' || ins.turnTo > 1)) {
        if (ins.turnTo > 1) { ins.turnTo = 0; ins.turnFrom = ins.turn; ins.turnT0 = now; placeFeatures(false); }
        choose('look');
      }

      // ambient habitat time: advances only while frames are drawn
      const ambientOn = HAB.ambient && !reduce && p < 0.9 && now - lastInput < AMBIENT_MS;
      if (ambientOn) clock += dt / 1000;

      let busy = contacts.step(now);
      const ease = (tau) => (reduce ? 1 : 1 - Math.exp(-dt / tau));
      ins.light += (ins.lightT - ins.light) * ease(240);
      if (Math.abs(ins.lightT - ins.light) > 0.003) busy = true; else ins.light = ins.lightT;
      if (ins.turn !== ins.turnTo) {
        const k = reduce ? 1 : clamp01((now - ins.turnT0) / 1500);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        ins.turn = k >= 1 ? ins.turnTo : lerp(ins.turnFrom, ins.turnTo, e);
        busy = busy || k < 1;
      }

      // the note: printed in by the press edge, turned as one sheet
      if (st.paper !== paperShown) { noteEl.style.clipPath = field.pressEdge(st.paper); paperShown = st.paper; }
      const sx = Math.abs(Math.cos(ins.turn));
      noteEl.style.transform = ins.turn ? `scaleX(${Math.max(sx, 0.002).toFixed(4)})` : '';
      stage.classList.toggle('is-back', ins.turn > Math.PI / 2);
      stage.style.setProperty('--light', ins.light.toFixed(3));
      if (ins.lx != null) {
        const r = R();
        specimen.style.setProperty('--px', `${(((ins.lx - r.x) / r.w) * 100).toFixed(1)}%`);
        specimen.style.setProperty('--py', `${(((ins.ly - r.y) / r.h) * 100).toFixed(1)}%`);
      }

      field.render({
        ...st,
        t: clock,
        quiet: st.paper >= 1 ? [] : field.quietFrom(p < 0.1 ? quietEls : quietEls.slice(1)),
        contacts: st.contacts.concat(contacts.list),
        inspect: inspecting ? { light: ins.light, turn: ins.turn } : null,
      });
      if (busy && active) invalidate();
      else if (ambientOn && active && !timer) timer = setTimeout(() => { timer = 0; invalidate(); }, 1000 / AMBIENT_FPS);
    }
    const quietEls = [q('.stage__title'), document.querySelector('.nav'), q('.stage__phase'), hint];
    function invalidate() { if (!raf && active) raf = requestAnimationFrame(frame); }

    new IntersectionObserver(([en]) => {
      active = en.isIntersecting;
      if (active) { lastInput = performance.now(); invalidate(); }
    }, { rootMargin: '10% 0px' }).observe(sec);
    window.addEventListener('scroll', () => { if (active) { lastInput = performance.now(); invalidate(); } }, { passive: true });
    window.addEventListener('resize', () => { layout(); paperShown = -1; if (ins.mode === 'surface') setLoupe(ins.lp.x, ins.lp.y); invalidate(); });

    /* ---------- presenting stops: one per phase */
    phases.forEach((ph) => AS.stops.push(() => {
      const top = sec.getBoundingClientRect().top + window.scrollY;
      return top + REP[ph.id] * (sec.offsetHeight - window.innerHeight);
    }));

    layout();
    setPhase(0);
  };

  AS.habitats.order.forEach((id) => AS.mountChapter(id));
})();
