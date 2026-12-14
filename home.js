// Home page: the pin and the tennis ball play their entrance once, when they scroll into view.
(function () {
  var els = document.querySelectorAll('.pin, .ball');
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { threshold: 1, rootMargin: '0px 0px -12% 0px' });
  els.forEach(function (el) { io.observe(el); });
})();
