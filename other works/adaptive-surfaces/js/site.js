/* ==========================================================================
   SITE — copy, navigation, opening, system, tone, presenting stops
   --------------------------------------------------------------------------
   Native vertical scroll is the narrative axis (no simulated camera).
   Presenting: → / PageDown next stop · ← / PageUp previous stop ·
               Home / Esc back to the beginning · End last stop · F full screen
               URL #n starts at stop n (rehearsal).
   Chapters add their own stops to AS.stops.
   ========================================================================== */

(function () {
  const $ = (id) => document.getElementById(id);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), AS.copy);

  /* ---------- copy */
  document.querySelectorAll('[data-copy]').forEach((el) => {
    const v = get(el.dataset.copy);
    if (v != null) el.innerHTML = v;
  });

  /* ---------- navigation: the five values in order, then the series */
  const navList = $('nav-list');
  const link = (href, html, cls, id) => {
    const a = document.createElement('a');
    a.className = `nav__item ${cls || ''}`.trim();
    a.href = href; a.innerHTML = html;
    if (id) a.dataset.id = id;
    navList.appendChild(a);
    return a;
  };
  AS.notes.forEach((n) => link(`#${n.id}`, `<i>${n.value}</i><span>${n.species}</span>`, '', n.id));
  link('#series', 'Series', 'nav__item--after nav__item--sep', 'series');
  link('#specimens', 'Specimens', 'nav__item--after', 'specimens');
  link('#system', 'Index', 'nav__item--index');

  /* ---------- system: the five, one line each */
  const sysList = $('system-list');
  AS.notes.forEach((n) => {
    const li = document.createElement('li');
    li.className = 'system__item';
    li.style.setProperty('--hue', n.palette[2]);
    li.innerHTML =
      `<a class="system__link" href="#${n.id}">` +
      `<span class="system__value">${n.value}</span>` +
      `<span class="system__species">${n.species}</span>` +
      `<span class="system__phrase">${n.phrase}</span></a>`;
    sysList.appendChild(li);
  });
  const grammar = $('system-grammar');
  AS.copy.system.grammar.forEach((g) => { const li = document.createElement('li'); li.textContent = g; grammar.appendChild(li); });

  /* ---------- tone (dark world / paper) + current section in the nav */
  const toned = Array.from(document.querySelectorAll('main > [data-tone], main > .shift'));
  let toneRaf = 0;
  function updateTone() {
    toneRaf = 0;
    const y = 28;
    let tone = document.body.dataset.tone, over = 'field';
    for (const el of toned) {
      const r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (el.classList.contains('shift')) {
          const k = (y - r.top) / r.height;
          tone = el.classList.contains('shift--light') ? (k > 0.55 ? 'light' : 'dark') : (k > 0.45 ? 'dark' : 'light');
        } else tone = el.dataset.tone;
        if (!el.classList.contains('chapter') && el.id !== 'top') over = 'page';
        break;
      }
    }
    document.body.dataset.tone = tone;
    document.body.dataset.over = over;
    const mid = window.innerHeight / 2;
    navList.querySelectorAll('.nav__item[data-id]').forEach((a) => {
      let sec = document.getElementById(a.dataset.id);
      if (a.dataset.id === 'series') sec = { getBoundingClientRect: () => spanRect('series', 'security') };
      const r = sec.getBoundingClientRect();
      a.setAttribute('aria-current', r.top <= mid && r.bottom > mid ? 'true' : 'false');
    });
  }
  const spanRect = (a, b) => ({ top: $(a).getBoundingClientRect().top, bottom: $(b).getBoundingClientRect().bottom });
  window.addEventListener('scroll', () => { if (!toneRaf) toneRaf = requestAnimationFrame(updateTone); }, { passive: true });
  window.addEventListener('resize', updateTone);
  updateTone();

  /* ---------- opening: five habitats meet in one engraved field;
                then the five values are printed in, as one system */
  (function opening() {
    const canvas = $('opening-field');
    const field = AS.Field(canvas, AS.habitats.opening);
    const title = document.querySelector('.opening__title');
    const line = document.querySelector('.opening__line');
    const values = $('opening-values');
    AS.notes.forEach((n, i) => {
      const li = document.createElement('li');
      li.className = 'opening__value pass';
      li.style.setProperty('--hue', n.palette[2]);
      li.style.setProperty('--i', i);
      li.innerHTML = `<a href="#${n.id}"><span class="opening__num">${n.value}</span><span class="spec">${n.species}</span></a>`;
      values.appendChild(li);
    });
    const items = Array.from(values.children);
    [title, line].forEach((el) => el.classList.add('pass'));
    let t0 = 0, raf = 0, visible = true;
    const camFor = () => ({ u: 0.66, v: 0.46, S: Math.max(field.w, field.h * 1.35) / 1.3 });

    function frame(now) {
      raf = 0;
      if (!t0) t0 = now;
      const k = reduce ? 1 : Math.min(1, (now - t0) / 3400);
      const intro = k * k * (3 - 2 * k);
      field.render({ cam: camFor(), intro, contacts: [], front: null, quiet: field.quietFrom([document.querySelector('.nav'), title, line]) });
      if (k > 0.3) title.classList.add('is-printed');
      if (k > 0.5) line.classList.add('is-printed');
      items.forEach((li, i) => { if (k > 0.62 + i * 0.075) li.classList.add('is-printed'); });
      if (visible && k < 1) raf = requestAnimationFrame(frame);
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) go(); }).observe(canvas);
    window.addEventListener('resize', () => { field.resize(); go(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    go();
  })();

  /* ---------- presenting stops */
  const sectionTop = (id) => () => document.getElementById(id).getBoundingClientRect().top + window.scrollY;
  AS.stops = AS.stops || [];
  AS.stops.push(() => 0, sectionTop('system'), sectionTop('series'), sectionTop('compare'), sectionTop('security'), sectionTop('specimens'), sectionTop('closing'));
  const stopList = () => Array.from(new Set(AS.stops.map((f) => Math.round(f())))).sort((a, b) => a - b);

  function go(y) { window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); }
  function next() { const y = window.scrollY; const s = stopList().find((v) => v > y + 4); go(s != null ? s : document.body.scrollHeight); }
  function prev() { const y = window.scrollY; const s = stopList().reverse().find((v) => v < y - 4); go(s != null ? s : 0); }
  AS.site = { next, prev, home: () => go(0), stops: stopList };

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.target.matches('input, textarea, select') || document.querySelector('dialog[open]')) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'Escape': if ((AS.inspectEscapes || []).some((f) => f())) break; e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(stopList().pop()); break;
      case 'f': case 'F':
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
        break;
    }
  });
  document.addEventListener('click', (e) => {
    const home = e.target.closest('[data-action="home"]');
    if (home) { e.preventDefault(); go(0); }
  });

  window.addEventListener('load', () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (Number.isFinite(n) && String(n) === location.hash.slice(1)) {
      const s = stopList();
      window.scrollTo({ top: s[Math.max(0, Math.min(s.length - 1, n - 1))], behavior: 'auto' });
    }
  });
})();
