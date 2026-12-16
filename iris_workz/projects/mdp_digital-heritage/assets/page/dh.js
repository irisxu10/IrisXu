/* Digital Heritage — page behaviour.
   1. Digital heritage field: hover / focus / tap a trace or field to see where it belongs.
   2. Concept map: hover / focus a term to light its counterpart.
   3. Original documentation viewer (<dialog>).
   4. Current web interpretation: one input, two views. A browser interpretation of the documented
      gesture table (Tap / Grasp / Swipe), not the original VR implementation.
   No external requests. Respects prefers-reduced-motion: state changes stay, motion goes. */
(() => {
  'use strict';

  const SCRIPT_SRC = document.currentScript && document.currentScript.src;
  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceQ.matches;

  /* 1 · digital heritage field ---------------------------------------------------------- */
  const venn = document.querySelector('[data-dh-venn]');
  if (venn) {
    const NAMES = { p: 'personal information', c: 'virtual currency', w: 'digital resources and works' };
    const items = [...venn.querySelectorAll('.dh-venn-item')];
    const fields = [...venn.querySelectorAll('.dh-venn-field')];
    const shapes = [...venn.querySelectorAll('.dh-venn-f')];
    const out = venn.querySelector('[data-dh-venn-readout]');
    const idle = out.textContent;
    const fs = (el) => el.dataset.f.split(' ');

    const clear = () => {
      delete venn.dataset.active;
      [...items, ...fields, ...shapes].forEach((e) => e.classList.remove('is-on', 'is-self'));
      out.textContent = idle;
    };
    const show = (el) => {
      clear();
      venn.dataset.active = '';
      const own = fs(el);
      shapes.forEach((s) => s.classList.toggle('is-on', own.includes(s.dataset.f)));
      fields.forEach((f) => f.classList.toggle('is-on', own.includes(f.dataset.f)));
      if (el.classList.contains('dh-venn-item')) {
        el.classList.add('is-on', 'is-self');
        out.textContent = el.textContent + ' · ' + own.map((f) => NAMES[f]).join(' + ');
      } else {
        const inField = items.filter((i) => fs(i).includes(own[0]));
        inField.forEach((i) => i.classList.add('is-on'));
        out.textContent = NAMES[own[0]] + ' · ' + inField.length + ' traces';
      }
    };
    [...items, ...fields].forEach((el) => {
      el.addEventListener('pointerenter', () => show(el));
      el.addEventListener('focus', () => show(el));
      el.addEventListener('click', () => show(el));
      el.addEventListener('pointerleave', () => { if (document.activeElement !== el) clear(); });
      el.addEventListener('blur', clear);
    });
  }

  /* 2 · concept map -------------------------------------------------------------------- */
  const map = document.querySelector('[data-dh-map]');
  if (map) {
    const rows = [...map.querySelectorAll('li[data-pair]')];
    const out = map.querySelector('[data-dh-map-readout]');
    const idle = out.textContent;
    const on = (li) => {
      rows.forEach((r) => r.classList.toggle('is-on', r === li));
      map.dataset.pair = li.dataset.pair;
      const [a, b] = li.querySelectorAll('button');
      out.textContent = a.textContent + ' ↔ ' + b.textContent;
    };
    const off = () => {
      rows.forEach((r) => r.classList.remove('is-on'));
      delete map.dataset.pair;
      out.textContent = idle;
    };
    rows.forEach((li) => li.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('pointerenter', () => on(li));
      btn.addEventListener('focus', () => on(li));
      btn.addEventListener('click', () => on(li));
      btn.addEventListener('pointerleave', () => { if (!map.contains(document.activeElement)) off(); });
      btn.addEventListener('blur', () => setTimeout(() => { if (!map.contains(document.activeElement)) off(); }, 0));
    }));
  }

  /* 3 · original documentation viewer --------------------------------------------------- */
  const dlg = document.querySelector('[data-dh-viewer]');
  const pageBtns = document.querySelectorAll('[data-dh-pages] button');
  if (dlg && typeof dlg.showModal === 'function') {
    const img = dlg.querySelector('[data-dh-viewer-img]');
    const cap = dlg.querySelector('[data-dh-viewer-cap]');
    pageBtns.forEach((b) => b.addEventListener('click', () => {
      img.src = b.dataset.full;
      img.alt = 'Original documentation. ' + b.dataset.caption;
      cap.textContent = b.dataset.caption;
      dlg.showModal();
    }));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  } else {
    pageBtns.forEach((b) => b.addEventListener('click', () => { window.location.href = b.dataset.full; }));
  }

  /* 4 · one input, two views ------------------------------------------------------------- */
  const stage = document.querySelector('[data-dh-stage]');
  if (stage) initStage(stage);

  function initStage(stage) {
    const cv = stage.querySelector('[data-dh-virtual]');
    const cw = stage.querySelector('[data-dh-wall]');
    const vx = cv.getContext && cv.getContext('2d');
    const wx = cw.getContext && cw.getContext('2d');
    if (!vx || !wx || !SCRIPT_SRC) { stage.classList.add('is-static'); return; }

    const vState = stage.querySelector('[data-dh-vstate]');
    const wState = stage.querySelector('[data-dh-wstate]');
    const hint = stage.querySelector('[data-dh-hint]');
    const readout = document.querySelector('[data-dh-readout]');
    const keys = document.querySelectorAll('[data-dh-do]');
    const graspBtn = document.querySelector('[data-dh-do="grasp"]');

    const PERSP = [{ yaw: -0.42, pitch: 0.06, name: 'A' }, { yaw: 0.36, pitch: 0.02, name: 'B' }, { yaw: -0.02, pitch: 0.16, name: 'C' }];
    const S = {
      scene: 0, from: 0, morph: 1, names: ['outdoor', 'home', 'working'],
      yaw: 0, yawT: 0, disp: 0, dispT: 0, grasp: false,
      p: 0, camYaw: PERSP[0].yaw, camPitch: PERSP[0].pitch,
      speed: 1, drift: 0, steps: [[0, 0], [0, 0], [0, 0]], nextStep: 0,
    };
    let clouds = null, N = 0, dirs = null;
    let dpr = 1, visible = false, raf = 0, last = 0;

    /* data */
    const decode = (sc) => {
      const bin = atob(sc.points), n = sc.n, k = sc.aspect * 0.9;
      const o = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), c: new Array(n) };
      for (let i = 0; i < n; i++) {
        const j = i * 6;
        o.x[i] = (bin.charCodeAt(j) / 255 - 0.5) * 2 * k;
        o.y[i] = (bin.charCodeAt(j + 1) / 255 - 0.5) * 2 * 0.9;
        o.z[i] = (bin.charCodeAt(j + 2) / 255 - 0.5) * 1.7;
        const r = bin.charCodeAt(j + 3), g = bin.charCodeAt(j + 4), b = bin.charCodeAt(j + 5);
        const lift = 1.18;
        o.c[i] = 'rgb(' + Math.min(255, r * lift | 0) + ',' + Math.min(255, g * lift | 0) + ',' + Math.min(255, b * lift | 0) + ')';
      }
      return o;
    };
    const load = () => {
      fetch(new URL('../interaction/clouds.json', SCRIPT_SRC))
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((json) => {
          clouds = json.scenes.map(decode);
          S.names = json.scenes.map((s) => s.name);
          N = Math.min(...clouds.map((c) => c.n));
          dirs = new Float32Array(N * 4);
          let seed = 7;
          const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          for (let i = 0; i < N; i++) {
            const t = rnd() * Math.PI * 2, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u);
            dirs[i * 4] = s * Math.cos(t); dirs[i * 4 + 1] = u; dirs[i * 4 + 2] = s * Math.sin(t);
            dirs[i * 4 + 3] = 0.12 + rnd() * rnd() * 1.1;
          }
          setText(); nextHint(); kick();
        })
        .catch(() => {
          stage.classList.add('is-static');
          readout.textContent = 'The interactive view could not load here, so the original stills are shown.';
        });
    };

    /* wall geometry: line architecture in the colours of the surviving projection scenes */
    const SEG = [];
    (function build() {
      let seed = 11;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let x = -9; x < 9; x += 0.3) {                           // façade mullions (group 0, drifts)
        const h = 1.6 + rnd() * 1.4;
        SEG.push({ a: [x, 0, 6], b: [x, h, 6], k: 0, g: 0, drift: true });
        if (rnd() < 0.35) SEG.push({ a: [x + 0.06, 0.2, 6], b: [x + 0.06, h * 0.8, 6], k: 0, g: 0, drift: true });
      }
      for (let y = 0.55; y < 2.8; y += 0.55) SEG.push({ a: [-9, y, 6], b: [9, y, 6], k: 1, g: 0 });   // floors
      SEG.push({ a: [-9, 2.9, 6], b: [9, 2.9, 6], k: 1, g: 0 });
      for (let x = -14; x < 14; x += 0.9) SEG.push({ a: [x, 0, 11], b: [x, 2.2 + rnd() * 1.6, 11], k: 2, g: 1, drift: true }); // back block
      SEG.push({ a: [-14, 2.4, 11], b: [14, 2.4, 11], k: 2, g: 1 });
      for (let i = 0; i < 26; i++) {                                 // long construction lines (group 2)
        const y0 = rnd() * 3.6, y1 = y0 + (rnd() - 0.5) * 2.4, z0 = 1.5 + rnd() * 9, z1 = z0 + (rnd() - 0.5) * 6;
        SEG.push({ a: [-12, y0, z0], b: [12, y1, z1], k: rnd() < 0.5 ? 3 : 4, g: 2 });
      }
      for (let x = -12; x <= 12; x += 2) SEG.push({ a: [x * 0.4, 0, 0.4], b: [x * 2.2, 0, 26], k: 5, g: 2 }); // ground
      [3, 8, 16].forEach((z) => SEG.push({ a: [-16, 0, z], b: [16, 0, z], k: 5, g: 2 }));
      const house = [[-3, 0], [-3, 1.1], [-2.1, 1.7], [-1.2, 1.1], [-1.2, 0]];       // a roofline, as in projection a
      for (let i = 0; i < house.length - 1; i++) SEG.push({ a: [house[i][0], house[i][1], 3.2], b: [house[i + 1][0], house[i + 1][1], 3.2], k: 3, g: 2 });
    })();
    const STROKE = ['rgba(196,65,47,.55)', 'rgba(196,65,47,.85)', 'rgba(196,65,47,.28)', 'rgba(219,140,46,.75)', 'rgba(196,65,47,.45)', 'rgba(120,110,100,.22)'];

    /* sizing */
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      [cv, cw].forEach((c) => {
        const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      });
      draw();
    };
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);

    /* rendering */
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function drawVirtual(t) {
      const W = cv.width, H = cv.height;
      vx.globalAlpha = 1; vx.fillStyle = '#070908'; vx.fillRect(0, 0, W, H);
      if (!clouds) return;
      const A = clouds[S.from], B = clouds[S.scene], m = ease(Math.min(1, S.morph));
      const yaw = S.yaw + (RM() ? 0 : Math.sin(t * 0.00023) * 0.05);
      const c = Math.cos(yaw), s = Math.sin(yaw), D = 3.3, d = S.disp;
      const scale = Math.min(W / 3.5, H / 2.05), cx = W / 2, cy = H / 2;
      vx.globalAlpha = 0.95 - d * 0.4;
      for (let i = 0; i < N; i++) {
        let X = A.x[i] + (B.x[i] - A.x[i]) * m, Y = A.y[i] + (B.y[i] - A.y[i]) * m, Z = A.z[i] + (B.z[i] - A.z[i]) * m;
        if (d > 0.001) {
          const q = i * 4, sp = dirs[q + 3] * d;
          X += dirs[q] * sp + X * d * 0.55; Y += dirs[q + 1] * sp + Y * d * 0.55; Z += dirs[q + 2] * sp + Z * d * 0.8;
        }
        const x2 = X * c + Z * s, z2 = -X * s + Z * c, depth = D + z2;
        if (depth < 0.35) continue;
        const f = D / depth, px = cx + x2 * f * scale, py = cy + Y * f * scale, sz = Math.max(1.2, 2.1 * dpr * f);
        if (px < -4 || px > W + 4 || py < -4 || py > H + 4) continue;
        vx.fillStyle = m < 0.5 ? A.c[i] : B.c[i];
        vx.fillRect(px, py, sz, sz);
      }
      vx.globalAlpha = 1;
    }

    function drawWall() {
      const W = cw.width, H = cw.height;
      wx.fillStyle = '#F6F3EE'; wx.fillRect(0, 0, W, H);
      const cyw = Math.cos(S.camYaw), syw = Math.sin(S.camYaw), cp = Math.cos(S.camPitch), sp = Math.sin(S.camPitch);
      const fl = Math.max(W, H * 1.6) * 0.62, ox = W / 2, oy = H * 0.62;
      const cam = (p) => {           // world -> camera space
        const x = p[0], y = p[1] - 1.15, z = p[2] + 2.2;
        const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
        return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
      };
      const drift = S.drift;
      wx.lineWidth = Math.max(1, dpr * 0.9);
      for (const sg of SEG) {
        const st = S.steps[sg.g];
        let dx = st[0], dy = st[1];
        let ax = sg.a[0], bx = sg.b[0];
        if (sg.drift) {
          const span = sg.g === 0 ? 18 : 28, half = span / 2;
          const sh = ((((ax + drift * (sg.g === 0 ? 1 : 0.55)) + half) % span) + span) % span - half - ax;
          ax += sh; bx += sh;
        } else if (sg.g === 2 && sg.k !== 5) { dx += Math.sin(drift * 0.13) * 0.6; }
        let a = cam([ax + dx, sg.a[1] + dy, sg.a[2]]), b = cam([bx + dx, sg.b[1] + dy, sg.b[2]]);
        const near = 0.25;
        if (a[2] < near && b[2] < near) continue;
        if (a[2] < near || b[2] < near) {   // clip to the near plane
          const t = (near - a[2]) / (b[2] - a[2]);
          const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near];
          if (a[2] < near) a = p; else b = p;
        }
        wx.strokeStyle = STROKE[sg.k];
        wx.beginPath();
        wx.moveTo(ox + (a[0] / a[2]) * fl, oy - (a[1] / a[2]) * fl);
        wx.lineTo(ox + (b[0] / b[2]) * fl, oy - (b[1] / b[2]) * fl);
        wx.stroke();
      }
    }

    function draw(t = performance.now()) { drawVirtual(t); drawWall(); }

    /* animation */
    function step(t) {
      raf = 0;
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      let busy = false;
      const approach = (cur, target, rate) => {
        const v = cur + (target - cur) * (1 - Math.exp(-rate * dt));
        if (Math.abs(target - v) > 0.0008) busy = true; else return target;
        return v;
      };
      if (S.morph < 1) { S.morph = Math.min(1, S.morph + dt / 1.1); busy = true; }
      S.yaw = approach(S.yaw, S.yawT, 4);
      S.disp = approach(S.disp, S.dispT, S.dispT > S.disp ? 3.2 : 2.2);
      S.camYaw = approach(S.camYaw, PERSP[S.p].yaw, 3);
      S.camPitch = approach(S.camPitch, PERSP[S.p].pitch, 3);
      if (S.speed !== 0) { S.drift += S.speed * 0.42 * dt; busy = true; }
      if (S.grasp && t > S.nextStep) { jump(); S.nextStep = t + 170; }
      if (S.grasp) busy = true;
      draw(t);
      busy = true;                                    // keep the slow idle drift alive while visible
      if (busy && visible && !RM() && !document.hidden) raf = requestAnimationFrame(step);
    }
    function kick() {
      if (RM()) { draw(); return; }
      if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(step); }
    }
    const jump = () => {                              // discrete movement: groups snap to new offsets
      const q = () => (Math.round(Math.random() * 4) - 2);
      S.steps = [[q() * 0.35, q() * 0.12], [q() * 0.5, q() * 0.1], [q() * 0.45, q() * 0.18]];
    };

    /* the three gestures ------------------------------------------------------------- */
    const dirWord = (v) => (v === 0 ? 'still' : (v < 0 ? '← ' : '→ ') + ['', 'slow', 'medium', 'fast'][Math.abs(v)]);
    function setText() {
      const deg = Math.round(S.yawT * 57.3);
      vState.textContent = 'Scene ' + (S.scene + 1) + ' of 3 · ' + S.names[S.scene] + ' · view ' + (deg > 0 ? '+' : '') + deg + '° · particles ' + (S.grasp ? 'dispersed' : 'gathered');
      wState.textContent = 'Perspective ' + PERSP[S.p].name + ' · content ' + dirWord(S.speed) + ' · images ' + (S.grasp ? 'moving in steps' : 'settled');
    }
    function report(input, head, wall) {
      readout.textContent = '';
      const b = document.createElement('b'); b.textContent = input;
      const i = document.createElement('i'); i.textContent = 'wall: ';
      readout.append(b, ' · headset: ' + head + ' · ', i, wall);
      setText();
      [vState, wState].forEach((el) => { el.classList.add('is-flash'); });
      stage.classList.add('is-pulse');
      clearTimeout(report.t);
      report.t = setTimeout(() => { [vState, wState].forEach((el) => el.classList.remove('is-flash')); stage.classList.remove('is-pulse'); }, 420);
    }
    const done = new Set();
    const HINTS = { tap: 'Tap to change scene', grasp: 'Press and hold to grasp', swipe: 'Swipe sideways to shift' };
    function nextHint(kind) {
      if (kind) done.add(kind);
      const k = ['tap', 'grasp', 'swipe'].find((x) => !done.has(x));
      hint.textContent = k ? HINTS[k] : '';
    }

    function tap() {
      if (!clouds) return;
      S.from = S.scene; S.scene = (S.scene + 1) % clouds.length; S.morph = RM() ? 1 : 0;
      S.p = (S.p + 1) % PERSP.length;
      if (RM()) { S.camYaw = PERSP[S.p].yaw; S.camPitch = PERSP[S.p].pitch; }
      report('Tap', 'scene ' + (S.scene + 1) + ' of 3, ' + S.names[S.scene], 'perspective shifts to ' + PERSP[S.p].name);
      nextHint('tap'); kick();
    }
    function grasp(on) {
      if (!clouds || S.grasp === on) return;
      S.grasp = on; S.dispT = on ? 1 : 0;
      if (graspBtn) graspBtn.setAttribute('aria-pressed', String(on));
      if (on) { jump(); S.nextStep = performance.now() + 170; } else { S.steps = [[0, 0], [0, 0], [0, 0]]; }
      if (RM()) S.disp = S.dispT;
      report(on ? 'Grasp' : 'Release', on ? 'particles disperse' : 'particles gather again', on ? 'images move in discrete steps' : 'images settle');
      if (!on) nextHint('grasp');
      kick();
    }
    function swipe(dir) {
      if (!clouds) return;
      S.yawT = Math.max(-1.4, Math.min(1.4, S.yawT + dir * 0.5));
      S.speed = Math.max(-3, Math.min(3, S.speed + dir));
      if (RM()) { S.yaw = S.yawT; S.drift += dir * 0.9; }
      report('Swipe ' + (dir < 0 ? '←' : '→'), 'view turns ' + (dir < 0 ? 'left' : 'right'), 'content speed ' + dirWord(S.speed));
      nextHint('swipe'); kick();
    }

    /* pointer: tap, hold (grasp), horizontal swipe */
    let pd = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      pd = { id: e.pointerId, x: e.clientX, y: e.clientY, swiped: false, held: false, moved: false };
      pd.timer = setTimeout(() => { if (pd && !pd.swiped && !pd.moved) { pd.held = true; grasp(true); } }, 280);
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pd || e.pointerId !== pd.id || pd.swiped || pd.held) return;
      const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { pd.swiped = true; clearTimeout(pd.timer); swipe(dx < 0 ? -1 : 1); }
      else if (Math.hypot(dx, dy) > 12) { pd.moved = true; clearTimeout(pd.timer); }
    });
    const end = (e, cancelled) => {
      if (!pd || e.pointerId !== pd.id) return;
      clearTimeout(pd.timer);
      if (pd.held) grasp(false);
      else if (!pd.swiped && !pd.moved && !cancelled) tap();
      pd = null;
    };
    stage.addEventListener('pointerup', (e) => end(e, false));
    stage.addEventListener('pointercancel', (e) => end(e, true));
    stage.addEventListener('contextmenu', (e) => e.preventDefault());

    /* keyboard: Enter taps, Space taps or (held) grasps, arrows swipe */
    let spaceTimer = 0, spaceHeld = false, spaceDown = false;
    stage.addEventListener('keydown', (e) => {
      if (e.target !== stage) return;
      if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); }
      else if (e.key === ' ') {
        e.preventDefault();
        if (e.repeat || spaceDown) return;
        spaceDown = true;
        spaceTimer = setTimeout(() => { spaceHeld = true; grasp(true); }, 280);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); swipe(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    stage.addEventListener('keyup', (e) => {
      if (e.key !== ' ' || !spaceDown) return;
      e.preventDefault(); spaceDown = false; clearTimeout(spaceTimer);
      if (spaceHeld) { spaceHeld = false; grasp(false); } else tap();
    });
    stage.addEventListener('blur', () => {
      clearTimeout(spaceTimer); spaceDown = false;
      if (spaceHeld) { spaceHeld = false; grasp(false); }
    });

    /* buttons: the same three gestures, for anyone not using a pointer or keyboard on the stage */
    keys.forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.dhDo;
      if (k === 'tap') tap();
      else if (k === 'grasp') grasp(!S.grasp);
      else swipe(k === 'left' ? -1 : 1);
    }));

    /* visibility + lazy data */
    let requested = false;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && !requested) { requested = true; load(); }
        visible = en.isIntersecting && en.intersectionRatio > 0;
        if (visible) { size(); kick(); }
      });
    }, { rootMargin: '600px 0px' }) : null;
    if (io) io.observe(stage); else { visible = true; requested = true; load(); size(); }
    document.addEventListener('visibilitychange', kick);
    reduceQ.addEventListener && reduceQ.addEventListener('change', () => { draw(); kick(); });
  }
})();
