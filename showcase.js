// Tap any screenshot to see it full size; tap again to close. 
(function () {
  const lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = '<img alt="">';
  document.body.appendChild(lb);
  lb.addEventListener('click', () => lb.classList.remove('on'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.classList.remove('on'); });
  document.querySelectorAll('[data-zoom] img').forEach((img) => img.addEventListener('click', () => {
    lb.firstChild.src = img.src; lb.firstChild.alt = img.alt; lb.classList.add('on');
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
