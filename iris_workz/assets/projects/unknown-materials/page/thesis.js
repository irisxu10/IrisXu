// The model in interactive/viscous.js is specimen 01 extracted verbatim
// from mdp/unknown-materials/js/materials.js, with a single constructor export.
(() => {
  const canvas = document.querySelector('.um canvas');
  const button = document.querySelector('#press');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.ThesisViscous) {
    canvas.remove();
    button.remove();
    document.querySelector('.stage p').hidden = false;
    return;
  }
  const model = new window.ThesisViscous(1301);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scale, contact, frame, previous, time = 0, until = 0;
  function draw() {
    const ratio = canvas.width / canvas.clientWidth;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale * ratio, scale * ratio);
    ctx.save();
    model.draw(ctx, 1 / scale, time);
    ctx.restore();
  }
  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    scale = Math.min(canvas.clientWidth * .27, canvas.clientHeight * .33);
    model.update(0, time, []);
    draw();
  }).observe(canvas);

  // No ambient animation. Only run during contact and a short recovery.
  function update(now) {
    const dt = Math.max(0, Math.min((now - previous) / 1000, 1 / 30));
    previous = now;
    time += dt;
    model.update(dt, time, contact ? [contact] : []);
    draw();
    frame = contact || now < until ? requestAnimationFrame(update) : 0;
  }
  function start(id, x = .57, y = 0) {
    contact = {id, x, y};
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(update);
    }
  }
  function release() {
    if (!contact) return;
    contact = null;
    // explanation follows the first release (presentation only; model untouched)
    canvas.closest('.um-encounter')?.classList.add('is-touched');
    until = performance.now() + (reduced.matches ? 420 : 3600);
  }
  function move(event) {
    if (event.pointerId !== contact?.id) return;
    const rect = canvas.getBoundingClientRect();
    contact.x = (event.clientX - rect.left - rect.width / 2) / scale;
    contact.y = (event.clientY - rect.top - rect.height / 2) / scale;
  }
  canvas.addEventListener('pointermove', move);
  for (const target of [canvas, button]) {
    target.addEventListener('pointerdown', event => {
      if (event.button !== 0 || contact) return;
      target.setPointerCapture(event.pointerId);
      start(event.pointerId);
      if (target === canvas) move(event);
    });
    for (const name of ['pointerup','pointercancel','lostpointercapture']) {
      target.addEventListener(name, e => { if (e.pointerId === contact?.id) release(); });
    }
    target.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) start('key');
      }
    });
    target.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
    target.addEventListener('blur', release);
  }
  button.addEventListener('click', e => {
    if (e.detail === 0 && !contact) {
      start('assist');
      setTimeout(() => { if (contact?.id === 'assist') release(); }, 650);
    }
  });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
})();
