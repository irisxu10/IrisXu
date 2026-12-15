/* ==========================================================================
   SERIES · COMPARE · SECURITY · FINAL SPECIMENS · DETAIL
   --------------------------------------------------------------------------
   Everything here shows Iris's final artwork, never a generated stand-in.
   Crops are windows onto the same images (no re-encoding, no upscaling
   beyond the derived master).
   ========================================================================== */

(function () {
  const $ = (id) => document.getElementById(id);
  const ASPECT = AS.ASPECT;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIDE_NAME = { front: 'front', back: 'back', upright: 'back' };

  /* a window onto a region of an image (region in percent of that image) */
  function crop(src, region, imgAspect, alt) {
    const r = region || { x: 0, y: 0, w: 100, h: 100 };
    const box = document.createElement('div');
    box.className = 'crop';
    box.style.aspectRatio = ((r.w / 100) * imgAspect / (r.h / 100)).toFixed(4);
    const img = document.createElement('img');
    img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
    img.alt = alt || '';
    img.src = src;
    img.style.width = `${(100 / r.w) * 100}%`;
    img.style.left = `${(-r.x / r.w) * 100}%`;
    img.style.top = `${(-r.y / r.h) * 100}%`;
    box.appendChild(img);
    return box;
  }
  const responsive = (img, set, sizes) => {
    img.srcset = `${set.thumb} 420w, ${set.mid} 960w, ${set.full} 1505w`;
    img.sizes = sizes; img.src = set.mid;
  };

  /* ==================================================================
     DETAIL — the ten sides at full resolution
     ================================================================== */
  const sides = [];
  AS.notes.forEach((n) => { sides.push({ n, side: 'front' }); sides.push({ n, side: 'upright' }); });
  const dlg = $('detail'), view = $('detail-view'), dimg = $('detail-img'), dtitle = $('detail-title');
  const btn = (k) => dlg.querySelector(`[data-detail="${k}"]`);
  ['prev', 'next', 'zoom', 'close'].forEach((k) => { btn(k).textContent = AS.copy.detail[k]; });
  let cur = 0, zoomed = false, opener = null;

  function showSide(i) {
    cur = (i + sides.length) % sides.length;
    const { n, side } = sides[cur];
    const a = n.art[side];
    dimg.src = a.master;
    dimg.alt = `${n.value} ${n.species}, ${SIDE_NAME[side]} — Iris’s final banknote artwork`;
    dtitle.innerHTML = `<span>${n.value}</span> ${n.species} <span>· ${SIDE_NAME[side]}</span>`;
    setZoom(false);
  }
  function setZoom(z, cx, cy) {
    zoomed = z;
    dlg.classList.toggle('is-zoomed', z);
    btn('zoom').textContent = z ? AS.copy.detail.fit : AS.copy.detail.zoom;
    btn('zoom').setAttribute('aria-pressed', String(z));
    if (z) {
      // 1 : 1 with the derived master — the largest size that is not an upscale
      const fx = cx == null ? 0.5 : cx, fy = cy == null ? 0.5 : cy;
      requestAnimationFrame(() => {
        view.scrollLeft = dimg.offsetWidth * fx - view.clientWidth / 2;
        view.scrollTop = dimg.offsetHeight * fy - view.clientHeight / 2;
      });
    }
  }
  AS.openDetail = function (id, side, from) {
    opener = from || document.activeElement;
    const i = sides.findIndex((s) => s.n.id === id && s.side === (side === 'back' ? 'upright' : side));
    showSide(Math.max(0, i));
    dlg.showModal();
    view.focus();
  };
  btn('prev').addEventListener('click', () => showSide(cur - 1));
  btn('next').addEventListener('click', () => showSide(cur + 1));
  btn('zoom').addEventListener('click', () => setZoom(!zoomed));
  btn('close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { if (opener && opener.focus) opener.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // drag to move when zoomed; click to zoom at a point
  let drag = null;
  view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sl: view.scrollLeft, st: view.scrollTop, moved: false }; });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (zoomed && drag.moved) { view.scrollLeft = drag.sl - dx; view.scrollTop = drag.st - dy; }
  });
  view.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && e.target === dimg) {
      const r = dimg.getBoundingClientRect();
      setZoom(!zoomed, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    }
    drag = null;
  });
  view.addEventListener('pointercancel', () => { drag = null; });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(true); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(false); }
    else if (!zoomed && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('button')) {
      e.preventDefault(); showSide(cur + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });

  const openable = (el, id, side) => {
    el.addEventListener('click', () => AS.openDetail(id, side, el));
  };

  /* ==================================================================
     SERIES — the five together, true proportions, fronts or backs
     ================================================================== */
  const sList = $('series-list'), sSide = $('series-side');
  let seriesSide = 'front';
  function toggleGroup(host, opts, cur, onPick) {
    const bs = opts.map(([id, label]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toggle__btn spec'; b.textContent = label;
      b.setAttribute('aria-pressed', String(id === cur));
      b.addEventListener('click', () => { bs.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); onPick(id); });
      host.appendChild(b);
      return b;
    });
    return bs;
  }
  const seriesImgs = [];
  AS.notes.forEach((n) => {
    const li = document.createElement('li');
    li.className = 'series__item';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'series__note';
    b.setAttribute('aria-label', `${n.value} ${n.species} — open detail`);
    const img = document.createElement('img');
    img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false; img.alt = '';
    responsive(img, n.art.front, '(max-width: 760px) 92vw, 18vw');
    b.appendChild(img);
    b.addEventListener('click', () => AS.openDetail(n.id, seriesSide, b));
    seriesImgs.push([img, n]);
    li.appendChild(b);
    const cap = document.createElement('p');
    cap.className = 'series__caption';
    cap.style.setProperty('--hue', n.palette[2]);
    cap.innerHTML = `<b>${n.value}</b><span class="series__species">${n.species}</span><span class="series__phrase">${n.phrase}</span>`;
    li.appendChild(cap);
    sList.appendChild(li);
  });
  toggleGroup(sSide, [['front', AS.copy.series.front], ['back', AS.copy.series.back]], 'front', (s) => {
    seriesSide = s;
    seriesImgs.forEach(([img, n]) => responsive(img, n.art[s], '(max-width: 760px) 92vw, 18vw'));
  });

  /* ==================================================================
     COMPARE — two at a time, one category at a time
     ================================================================== */
  const cats = AS.compare.categories;
  let cat = cats[0].id, pick = AS.compare.defaults.slice();
  const grid = $('compare-grid'), ctext = $('compare-text');
  toggleGroup($('compare-cats'), cats.map((c) => [c.id, c.label]), cat, (id) => { cat = id; renderCompare(); });
  const cols = [0, 1].map((k) => {
    const col = document.createElement('div');
    col.className = 'compare__col';
    const pickRow = document.createElement('div');
    pickRow.className = 'toggle toggle--values';
    pickRow.setAttribute('role', 'group');
    pickRow.setAttribute('aria-label', k ? AS.copy.compare.b : AS.copy.compare.a);
    const bs = AS.notes.map((n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toggle__btn'; b.textContent = n.value;
      b.setAttribute('aria-label', `${n.value} ${n.species}`);
      b.addEventListener('click', () => {
        if (pick[1 - k] === n.id) pick[1 - k] = pick[k];      // never the same note twice: swap
        pick[k] = n.id; renderCompare();
      });
      pickRow.appendChild(b);
      return [b, n.id];
    });
    const panel = document.createElement('div');
    panel.className = 'compare__panel';
    const cap = document.createElement('p');
    cap.className = 'compare__caption';
    col.append(pickRow, panel, cap);
    grid.appendChild(col);
    return { bs, panel, cap };
  });

  function compareRegion(n, c) {
    if (c.region === 'eye') {
      const e = n.features.eye, w = 42, h = 62;
      return { x: Math.max(0, Math.min(100 - w, e.x - w / 2)), y: Math.max(0, Math.min(100 - h, e.y - h / 2)), w, h };
    }
    return c.region;
  }
  function renderCompare() {
    const c = cats.find((x) => x.id === cat);
    grid.dataset.cat = cat;
    ctext.textContent = c.text;
    cols.forEach((col, k) => {
      const n = AS.note(pick[k]);
      col.bs.forEach(([b, id]) => b.setAttribute('aria-pressed', String(id === n.id)));
      col.panel.innerHTML = '';
      const side = c.side, aspect = side === 'upright' ? 1 / ASPECT : ASPECT;
      const view = crop(n.art[side].full, compareRegion(n, c), aspect, `${n.value} ${n.species}, ${c.label.toLowerCase()}`);
      const tall = c.id === 'thread' || c.id === 'watermark' || c.id === 'strategy';
      view.classList.toggle('crop--tall', tall);
      const open = document.createElement('button');
      open.type = 'button'; open.className = 'compare__open';
      open.setAttribute('aria-label', `${n.value} ${n.species} — open detail`);
      open.appendChild(view);
      openable(open, n.id, side === 'upright' ? 'back' : 'front');
      col.panel.appendChild(open);
      let extra = '';
      if (c.id === 'color') extra = `<span class="swatches">${n.palette.map((h) => `<i style="background:${h}" title="${h}"></i>`).join('')}</span>`;
      if (c.id === 'watermark') extra = `<span>${n.features.watermarkImage}</span>`;
      if (c.id === 'thread') extra = `<span>${n.features.windowMotif}</span>`;
      if (c.id === 'surface') extra = `<span>${n.features.skin.label}</span>`;
      if (c.id === 'strategy') extra = `<span class="compare__phrase">${n.phrase}</span><span>${n.sentence}</span>`;
      col.cap.innerHTML = `<b>${n.value} · ${n.species}</b>${extra}`;
    });
  }
  renderCompare();

  /* ==================================================================
     SECURITY / SURFACE — each shared feature across the five
     ================================================================== */
  const rows = $('security-rows');
  const head = document.createElement('div');
  head.className = 'security__row security__row--head';
  head.innerHTML = '<span></span>' + AS.notes.map((n) => `<span class="spec" style="--hue:${n.palette[2]}">${n.value} ${n.species}</span>`).join('');
  rows.appendChild(head);
  AS.security.forEach((f) => {
    const row = document.createElement('div');
    row.className = `security__row security__row--${f.id}`;
    const lab = document.createElement('div');
    lab.className = 'security__label';
    lab.innerHTML = `<p class="spec">${f.label}</p><p class="info">${f.text}</p>`;
    row.appendChild(lab);
    AS.notes.forEach((n) => {
      const cell = document.createElement('button');
      cell.type = 'button'; cell.className = 'security__cell';
      cell.setAttribute('aria-label', `${f.label}, ${n.value} ${n.species} — open detail`);
      cell.appendChild(crop(n.art.front.full, f.region, ASPECT, ''));
      openable(cell, n.id, 'front');
      row.appendChild(cell);
    });
    rows.appendChild(row);
  });

  /* ==================================================================
     FINAL SPECIMENS — front and back of each note
     ================================================================== */
  const gList = $('specimens-list');
  AS.notes.forEach((n) => {
    const li = document.createElement('li');
    li.className = 'specimens__item';
    li.style.setProperty('--hue', n.palette[2]);
    const pair = document.createElement('div');
    pair.className = 'specimens__pair';
    [['front', ASPECT], ['upright', 1 / ASPECT]].forEach(([side, asp]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `specimens__side specimens__side--${side}`;
      b.style.aspectRatio = asp.toFixed(4);
      b.setAttribute('aria-label', `${n.value} ${n.species}, ${SIDE_NAME[side]} — open detail`);
      const img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false; img.alt = '';
      responsive(img, n.art[side], side === 'front' ? '(max-width: 760px) 70vw, 44vw' : '(max-width: 760px) 26vw, 15vw');
      b.appendChild(img);
      openable(b, n.id, side === 'upright' ? 'back' : 'front');
      pair.appendChild(b);
    });
    li.appendChild(pair);
    const cap = document.createElement('p');
    cap.className = 'specimens__caption';
    cap.innerHTML = `<b>${n.value}</b><span class="specimens__species">${n.species}</span><span class="specimens__phrase">${n.phrase}</span>`;
    li.appendChild(cap);
    gList.appendChild(li);
  });

  void reduce;
})();
