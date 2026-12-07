// Tap any screenshot to see it larger: it opens gently over a calm background, with an X to close.
// Tapping outside the picture, the X or Escape closes it.
(function () {
  const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const lb = document.createElement('div'); lb.className = 'lb'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Picture');
  lb.innerHTML = `<button type="button" class="pv-close" aria-label="Close">${X}</button><img alt="">`;
  document.body.appendChild(lb);
  const pic = lb.querySelector('img'), close = lb.querySelector('.pv-close');
  let opener = null;
  const shut = () => { lb.classList.remove('on'); document.body.style.overflow = ''; setTimeout(() => { lb.hidden = true; }, 180); opener && opener.focus && opener.focus({ preventScroll: true }); };
  lb.addEventListener('click', (e) => { if (e.target !== pic) shut(); });
  close.addEventListener('click', shut);
  document.addEventListener('keydown', (e) => { if (!lb.hidden && e.key === 'Escape') shut(); });
  document.querySelectorAll('[data-zoom]:not(.photos [data-zoom]) img').forEach((img) => img.addEventListener('click', () => {
    opener = img; pic.src = img.dataset.full || img.src; pic.alt = img.alt;
    lb.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('on')); close.focus({ preventScroll: true });
  }));
})();
// Phones that open part-way down their page
document.querySelectorAll('.ph[data-start]').forEach((ph) => {
  const f = Number(ph.dataset.start); if (!f) return;
  const box = ph.querySelector('.in'), img = box.querySelector('img');
  img.loading = 'eager';
  const go = () => { box.scrollTop = f * img.getBoundingClientRect().height; };
  if (img.complete) go(); else img.addEventListener('load', go);
  window.addEventListener('resize', go);
});
// Phones scroll only once you click or tap them, so the page never gets stuck on one.
// They let go when the pointer leaves (mouse), when you tap elsewhere (touch), or on Escape.
(() => {
  const touch = matchMedia('(hover: none)').matches;
  let on = null;
  const off = () => { if (on) { on.classList.remove('on'); on = null; } };
  document.querySelectorAll('.ph:not([data-static])').forEach((ph) => {
    ph.tabIndex = 0;
    ph.setAttribute('role', 'button');
    ph.setAttribute('aria-label', (touch ? 'Tap' : 'Click') + ' to scroll this screen');
    const h = document.createElement('span'); h.className = 'hint'; h.textContent = touch ? 'Tap to scroll' : 'Click to scroll';
    ph.appendChild(h);
    const go = () => { if (on === ph) return; off(); on = ph; ph.classList.add('on'); };
    ph.addEventListener('click', go);
    ph.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on === ph ? off() : go(); ph.querySelector('.in').focus?.(); }
      if (on === ph && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); ph.querySelector('.in').scrollBy(0, e.key === 'ArrowDown' ? 80 : -80); }
    });
    if (!touch) ph.addEventListener('mouseleave', () => { if (on === ph) off(); });
  });
  // Touch screens have no hover: show each phone's hint briefly the first time it comes into view.
  if (touch && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const ph = e.target; seen.unobserve(ph);
      ph.classList.add('peek'); setTimeout(() => ph.classList.remove('peek'), 2200);
    }), { threshold: 0.6 });
    document.querySelectorAll('.ph:not([data-static])').forEach((ph) => seen.observe(ph));
  }
  document.addEventListener('pointerdown', (e) => { if (on && !on.contains(e.target)) off(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') off(); });
})();

// A page's bar that only appears once you scroll to a point (data-at: where, as a share of the page's height)
document.querySelectorAll('.ph .fx[data-at]').forEach((bar) => {
  const box = bar.closest('.sc').querySelector('.in'), img = box.querySelector('img'), at = Number(bar.dataset.at);
  const pad = () => parseFloat(getComputedStyle(box).paddingTop) || 0;
  const update = () => bar.classList.toggle('up', at * img.getBoundingClientRect().height + pad() < box.scrollTop + 0.6 * box.clientHeight);
  box.addEventListener('scroll', update, { passive: true }); img.addEventListener('load', update); window.addEventListener('resize', update); update();
});

// Photo pages: tap a photo to open it full screen, then swipe, use the arrows or the arrow keys to go through
// the rest, like the bread photos on Miel. Tap outside the photo, the X or Escape to close.
(() => {
  const box = document.querySelector('.photos'); if (!box) return;
  const imgs = [...box.querySelectorAll('img')].sort((a, b) => (a.dataset.i || 0) - (b.dataset.i || 0)), n = imgs.length;   // photo order, not column order
  const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const A = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const v = document.createElement('div');
  v.className = 'pv'; v.hidden = true; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Photos');
  v.innerHTML = `<button type="button" class="pv-close" aria-label="Close">${X}</button><div class="pv-track">` +
    imgs.map((im) => `<div class="pv-slide"><img class="pv-img" loading="lazy" alt="${im.alt}" src="${im.dataset.full || im.src}"></div>`).join('') +
    `</div><button type="button" class="pv-arrow pv-prev" aria-label="Previous">${A('M14.5 5l-7 7 7 7')}</button>` +
    `<button type="button" class="pv-arrow pv-next" aria-label="Next">${A('M9.5 5l7 7-7 7')}</button><div class="pv-count"></div>`;
  document.body.appendChild(v);
  const tr = v.querySelector('.pv-track'), count = v.querySelector('.pv-count'), close = v.querySelector('.pv-close');
  const prev = v.querySelector('.pv-prev'), next = v.querySelector('.pv-next');
  const cur = () => Math.round(tr.scrollLeft / tr.clientWidth);
  const show = () => { const i = cur(); count.textContent = `${i + 1} / ${n}`; prev.disabled = i === 0; next.disabled = i === n - 1; };
  const go = (i, smooth) => { tr.scrollTo({ left: i * tr.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); show(); };
  let opener = null;
  const open = (i) => {
    opener = imgs[i]; v.hidden = false; document.body.style.overflow = 'hidden';
    [i - 1, i, i + 1].forEach((k) => { const s = tr.children[k]; if (s) s.firstChild.loading = 'eager'; });
    go(i, false); close.focus();
  };
  const shut = () => { const i = cur(); v.hidden = true; document.body.style.overflow = ''; (imgs[i] || opener).focus?.({ preventScroll: true }); imgs[i].scrollIntoView({ block: 'nearest' }); };
  imgs.forEach((im, i) => { im.tabIndex = 0; im.addEventListener('click', () => open(i)); im.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } }); });
  let t; tr.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(show, 60); });
  prev.onclick = () => go(Math.max(0, cur() - 1), true); next.onclick = () => go(Math.min(n - 1, cur() + 1), true);
  close.onclick = shut;
  v.addEventListener('click', (e) => { if (!e.target.closest('.pv-img, .pv-arrow, .pv-close')) shut(); });
  addEventListener('resize', () => { if (!v.hidden) go(cur(), false); });
  document.addEventListener('keydown', (e) => {
    if (v.hidden) return;
    if (e.key === 'Escape') shut();
    if (e.key === 'ArrowRight') next.onclick();
    if (e.key === 'ArrowLeft') prev.onclick();
    if (e.key === 'Tab') { const f = [close, prev, next].filter((b) => !b.disabled), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  });
})();
