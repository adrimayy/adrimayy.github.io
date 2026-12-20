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

// Tap the portrait three times quickly to open the timeline (/t). Not shown anywhere on the page.
(function () {
  var me = document.querySelector('.me'); if (!me) return;
  var taps = [];
  me.addEventListener('click', function () {
    var t = Date.now(); taps = taps.filter(function (x) { return t - x < 700; }); taps.push(t);
    if (taps.length >= 3) { taps = []; location.href = '/t/'; }
  });
})();
