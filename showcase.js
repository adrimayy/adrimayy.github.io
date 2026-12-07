// Tap any screenshot to see it full size; tap again to close. 
(function () {
  const lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = '<img alt="">';
  document.body.appendChild(lb);
  lb.addEventListener('click', () => lb.classList.remove('on'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.classList.remove('on'); });
  document.querySelectorAll('[data-zoom] img').forEach((img) => img.addEventListener('click', () => {
    lb.firstChild.src = img.dataset.full || img.src; lb.firstChild.alt = img.alt; lb.classList.add('on');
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
