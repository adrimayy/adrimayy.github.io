/* Bruno's outlook, recomputed for today's date.
   Data: 40,000 simulated dogs that, like Bruno, were alive and relapse-free at day 412
   (see the researcher section). Each has a relapse day (65535 = never) and a death day,
   both counted from diagnosis. Each day the page keeps only the dogs that are still alive
   and relapse-free today, and computes everything from them. */
(function () {
  var LANG = document.documentElement.lang === 'es' ? 'es' : 'en';
  var ES = LANG === 'es';
  var DAY = 86400000;
  var TEAL = '#0f7a6c', ORG = '#c2410c', GRAY = '#8a8a8a', INK = '#1b1b1f', SOFT = '#66666e', GRID = '#ececec';

  var T = {
    en: {
      st_none: "Bruno's status: no relapse found.", st_report: 'Report a relapse', st_date: 'Date the relapse was found:',
      st_save: 'Save for everyone', st_saveNote: 'Opens GitHub with the file filled in. Click “Commit changes”; the page updates for everyone in about a minute.',
      st_preview: 'Preview on this device only', st_saved: function (d) { return 'Status: relapse found on ' + d + ' (saved for everyone).'; },
      st_undo: 'Undo (delete on GitHub)', st_prev: function (d) { return 'Previewing a relapse found on ' + d + ', on this device only.'; }, st_clear: 'Clear preview',
      statusLine: function (ev, d) { if (ev.comfort) return 'Since ' + d(ev.comfort.date) + ', he has been on comfort care only, which shortens the outlook.'; if (ev.response) return ev.response.result === 'none' ? "Rescue chemotherapy started " + d(ev.rescue ? ev.rescue.date : ev.response.date) + " but he didn't respond (" + d(ev.response.date) + '), which shortens the outlook.' : 'He started rescue chemotherapy ' + (ev.rescue ? 'on ' + d(ev.rescue.date) + ' ' : '') + 'and was back in remission on ' + d(ev.response.date) + ', which lengthens the outlook.'; if (ev.rescue) return 'He started rescue chemotherapy on ' + d(ev.rescue.date) + '. About half to two-thirds of dogs respond to it.'; return 'No treatment after the relapse has been recorded yet.'; },
      sinceRel: 'Months since relapse found', title: "Bruno's lymphoma has come back — Adriano Rangel",
      since: function (d) { return d < 14 ? d + (d === 1 ? ' day' : ' days') : d < 61 ? Math.round(d / 7) + ' weeks' : Math.round(d / 30.44) + ' months'; }, alive: 'Still alive', todayL: 'Today', mo: function (n) { return n + ' mo'; },
      stillAlive: 'Still alive', sinceDx: 'Time since diagnosis', yr: function (n) { return n === 0 ? '0' : n + ' yr'; },
      today: 'Bruno today', allDogs: 'All dogs, from diagnosis',
      allHere: function (p) { return p + ' of all dogs\nare still alive here'; },
      likeBruno: function (p) { return 'Dogs like Bruno:\n' + p + ' alive a year later'; },
      outOf100: 'Out of 100 dogs like Bruno', relapsed: function (n) { return 'Relapsed (' + n + ')'; },
      noRelapseBy: function (y, n) { return 'No relapse by ' + y + ' (' + n + ')'; },
      neverBack: 'Chance it never comes back', now: function (p) { return p + ' now'; },
      pathA: function (p) { return 'If the cancer comes back (' + p + ')'; },
      pathB: function (p) { return 'If it never comes back (' + p + ')'; },
      perMonth: "Chance it's that month", perYear: "Chance it's that year",
      mostLikely: function (m, p) { return 'Most likely: ' + m + '\n(' + p + " chance it's\nthat exact month)"; },
      flat: function (a, b) { return 'About ' + a + ' in the first year,\nthen about ' + b + ' each year'; },
      window68: '68% chance\nit falls here',
      in3: '3 months from now', in6: '6 months from now',
      anniv: function (n) { return n + ' years since diagnosis'; },
      bigMs: 'the big milestone',
      neverRow: function (p) { return '~' + p + ' chance it never comes back'; },
      coin: function (p) { return '<b>~' + p + '</b>, about a coin flip that it never comes back'; },
      relS: function (p, r) { return r > 55 ? 'Honestly, the cancer is still more likely than not to come back at some point (' + p + ').' : r < 45 ? 'The cancer is now less likely than not to come back (' + p + ' chance it does).' : "It's now about a coin flip whether the cancer comes back (" + p + ').'; }
    },
    es: {
      st_none: 'Estado de Bruno: no se ha encontrado ninguna recaída.', st_report: 'Reportar una recaída', st_date: 'Fecha en que se encontró la recaída:',
      st_save: 'Guardar para todos', st_saveNote: 'Abre GitHub con el archivo ya lleno. Haz clic en “Commit changes”; la página se actualiza para todos en un minuto.',
      st_preview: 'Vista previa solo en este dispositivo', st_saved: function (d) { return 'Estado: recaída encontrada el ' + d + ' (guardado para todos).'; },
      st_undo: 'Deshacer (borrar en GitHub)', st_prev: function (d) { return 'Vista previa de una recaída encontrada el ' + d + ', solo en este dispositivo.'; }, st_clear: 'Quitar vista previa',
      statusLine: function (ev, d) { if (ev.comfort) return 'Desde el ' + d(ev.comfort.date) + ' recibe solo cuidados de confort, lo que acorta el panorama.'; if (ev.response) return ev.response.result === 'none' ? 'Empezó quimioterapia de rescate el ' + d(ev.rescue ? ev.rescue.date : ev.response.date) + ', pero no respondió (' + d(ev.response.date) + '), lo que acorta el panorama.' : 'Empezó quimioterapia de rescate ' + (ev.rescue ? 'el ' + d(ev.rescue.date) + ' ' : '') + 'y volvió a remisión el ' + d(ev.response.date) + ', lo que alarga el panorama.'; if (ev.rescue) return 'Empezó quimioterapia de rescate el ' + d(ev.rescue.date) + '. Entre la mitad y dos tercios de los perros responden.'; return 'Todavía no se ha registrado ningún tratamiento después de la recaída.'; },
      sinceRel: 'Meses desde que se encontró la recaída', title: 'El linfoma de Bruno regresó — Adriano Rangel',
      since: function (d) { return d < 14 ? d + (d === 1 ? ' día' : ' días') : d < 61 ? Math.round(d / 7) + ' semanas' : Math.round(d / 30.44) + ' meses'; }, alive: 'Siguen vivos', todayL: 'Hoy', mo: function (n) { return n + ' m'; },
      stillAlive: 'Siguen vivos', sinceDx: 'Tiempo desde el diagnóstico', yr: function (n) { return n === 0 ? '0' : n + (n === 1 ? ' año' : ' años'); },
      today: 'Bruno hoy', allDogs: 'Todos los perros',
      allHere: function (p) { return p + ' de todos\nsigue vivo aquí'; },
      likeBruno: function (p) { return 'Perros como Bruno:\n' + p + ' vivos\nun año después'; },
      outOf100: 'De 100 perros como Bruno', relapsed: function (n) { return 'Recayeron (' + n + ')'; },
      noRelapseBy: function (y, n) { return 'Sin recaída en ' + y + ' (' + n + ')'; },
      neverBack: 'Probabilidad de que nunca regrese', now: function (p) { return p + ' hoy'; },
      pathA: function (p) { return 'Si el cáncer regresa (' + p + ')'; },
      pathB: function (p) { return 'Si nunca regresa (' + p + ')'; },
      perMonth: 'Probabilidad de que sea ese mes', perYear: 'Probabilidad de que sea ese año',
      mostLikely: function (m, p) { return 'Más probable: ' + m + '\n(' + p + ' de que sea\nese mes exacto)'; },
      flat: function (a, b) { return 'Alrededor de ' + a + ' el primer año,\ny luego alrededor de ' + b + '\ncada año'; },
      window68: '68 % de probabilidad\nde que sea aquí',
      in3: 'Dentro de 3 meses', in6: 'Dentro de 6 meses',
      anniv: function (n) { return n + ' años desde el diagnóstico'; },
      bigMs: 'la gran meta',
      neverRow: function (p) { return '~' + p + ' de probabilidad de que nunca regrese'; },
      coin: function (p) { return '<b>~' + p + '</b>, más o menos 50 y 50 de que nunca regrese'; },
      relS: function (p, r) { return r > 55 ? 'Siendo honestos, todavía es más probable que no que el cáncer regrese en algún momento (' + p + ').' : r < 45 ? 'Ahora es menos probable que no que el cáncer regrese (' + p + ' de probabilidad).' : 'Ahora es más o menos 50 y 50 que el cáncer regrese (' + p + ').'; }
    }
  }[LANG];

  function pct(x) { var v = Math.round(x); return ES ? v + ' %' : v + '%'; }
  function pct1(x) { var v = (Math.round(x * 10) / 10).toFixed(1); return ES ? v + ' %' : v + '%'; }
  var fmtMY = new Intl.DateTimeFormat(ES ? 'es-MX' : 'en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  var fmtMYs = new Intl.DateTimeFormat(ES ? 'es-MX' : 'en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  var fmtDMY = new Intl.DateTimeFormat(ES ? 'es-MX' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function my(d) { return fmtMY.format(d); }
  function mys(d) { return fmtMYs.format(d).replace('.', ''); }
  function dmy(d) { return fmtDMY.format(d); }
  function addDays(d, n) { return new Date(d.getTime() + n * DAY); }
  function q(arr, p) { if (!arr.length) return NaN; var a = arr.slice().sort(function (x, y) { return x - y; }); var i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); }
  function mean(fn, n) { var s = 0; for (var i = 0; i < n; i++) s += fn(i) ? 1 : 0; return n ? s / n : 0; }
  function dec(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Uint16Array(u.buffer); }
  function setK(k, html) { document.querySelectorAll('[data-k="' + k + '"]').forEach(function (el) { el.innerHTML = html; }); }
  function smooth(vals, binDays, sigmaDays, nBins) {
    var h = new Float64Array(nBins); vals.forEach(function (v) { var b = Math.floor(v / binDays); if (b >= 0 && b < nBins) h[b]++; });
    var s = sigmaDays / binDays, out = new Float64Array(nBins), r = Math.ceil(3 * s);
    for (var i = 0; i < nBins; i++) { var acc = 0, w = 0; for (var j = -r; j <= r; j++) { var k = i + j; var g = Math.exp(-0.5 * j * j / (s * s)); w += g; if (k >= 0 && k < nBins) acc += h[k] * g; } out[i] = acc / w; }
    return out; // counts per bin
  }


  var REPO = 'https://github.com/adrimayy/adrimayy.github.io';
  var DIR = 'dog-walking/bruno-status/';
  var EVENTS = ['relapse', 'rescue', 'response', 'comfort'];
  var EVL = {
    en: { relapse: 'Relapse found', rescue: 'Rescue chemotherapy started', response: 'Response to rescue', comfort: 'Comfort care only (stopped chemotherapy)',
          remission: 'Back in remission', none: "Didn't respond", short: { relapse: 'Relapse', rescue: 'Rescue chemo', response: 'Response', comfort: 'Comfort care' },
          head: "Bruno's status", none_yet: 'No relapse found.', add: 'Add an update', which: 'What happened?', when: 'Date:', result: 'Result:',
          save: 'Save for everyone', preview: 'Preview on this device only', clear: 'Clear preview', undo: 'undo on GitHub',
          note: 'Saving opens GitHub with a small file filled in. Click “Commit changes”; the page updates for everyone in about a minute.',
          prevNote: 'Previewing on this device only:', saved: 'saved' },
    es: { relapse: 'Recaída encontrada', rescue: 'Empezó quimioterapia de rescate', response: 'Respuesta al rescate', comfort: 'Solo cuidados de confort (dejó la quimioterapia)',
          remission: 'Volvió a remisión', none: 'No respondió', short: { relapse: 'Recaída', rescue: 'Quimio de rescate', response: 'Respuesta', comfort: 'Confort' },
          head: 'Estado de Bruno', none_yet: 'No se ha encontrado ninguna recaída.', add: 'Agregar una actualización', which: '¿Qué pasó?', when: 'Fecha:', result: 'Resultado:',
          save: 'Guardar para todos', preview: 'Vista previa solo en este dispositivo', clear: 'Quitar vista previa', undo: 'deshacer en GitHub',
          note: 'Guardar abre GitHub con un archivo pequeño ya lleno. Haz clic en “Commit changes”; la página se actualiza para todos en un minuto.',
          prevNote: 'Vista previa solo en este dispositivo:', saved: 'guardado' }
  }[LANG];

  function loadEvents() {
    var ps = EVENTS.map(function (k) { return fetch('/' + DIR + k + '.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); });
    ps.push(fetch('/dog-walking/bruno-status.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
    return Promise.all(ps).then(function (a) {
      var ev = {}; EVENTS.forEach(function (k, i) { if (a[i] && a[i].date) ev[k] = a[i]; });
      if (!ev.relapse && a[4] && a[4].relapse) ev.relapse = { date: a[4].relapse };
      return ev;
    });
  }
  function getPreview() { try { return JSON.parse(localStorage.getItem('brunoEvents') || 'null'); } catch (e) { return null; } }

  function statusUI(saved, preview, todayUTC) {
    var box = document.getElementById('status'); if (!box) return;
    var iso = function (d) { return d.toISOString().slice(0, 10); };
    var nice = function (s) { return dmy(new Date(s + 'T00:00:00Z')); };
    function evText(k, e) { return EVL[k] + (k === 'response' ? ' (' + (e.result === 'none' ? EVL.none : EVL.remission) + ')' : '') + ': ' + nice(e.date); }
    function saveURL(k, obj) { return REPO + '/new/main?filename=' + encodeURIComponent(DIR + k + '.json') + '&value=' + encodeURIComponent(JSON.stringify(obj, null, 2) + '\n'); }
    var html = '<b>' + EVL.head + '</b>';
    var keys = EVENTS.filter(function (k) { return saved[k]; });
    if (!keys.length && !preview) html += '<div>' + EVL.none_yet + '</div>';
    html += '<ul style="margin:.3rem 0 .2rem 1.1rem;padding:0">' + keys.map(function (k) { return '<li>' + evText(k, saved[k]) + ' · <a target="_blank" rel="noopener" href="' + REPO + '/delete/main/' + DIR + k + '.json">' + EVL.undo + '</a></li>'; }).join('') + '</ul>';
    if (preview) {
      html += '<div>' + EVL.prevNote + '</div><ul style="margin:.3rem 0 .2rem 1.1rem;padding:0">' + EVENTS.filter(function (k) { return preview[k] && !saved[k]; }).map(function (k) { var e = preview[k], o = { date: e.date }; if (e.result) o.result = e.result; return '<li>' + evText(k, e) + ' · <a target="_blank" rel="noopener" href="' + saveURL(k, o) + '">' + EVL.save + '</a></li>'; }).join('') + '</ul><button type="button" id="st-clear">' + EVL.clear + '</button>';
    }
    var avail = EVENTS.filter(function (k) { return !saved[k]; });
    if (avail.length) {
      html += '<div><button type="button" id="st-open">' + EVL.add + '</button></div><div id="st-form" hidden><div class="row"><label for="st-kind">' + EVL.which + '</label><br><select id="st-kind">' + avail.map(function (k) { return '<option value="' + k + '">' + EVL[k] + '</option>'; }).join('') + '</select></div>' +
        '<div class="row" id="st-resrow" hidden><label for="st-res">' + EVL.result + '</label><br><select id="st-res"><option value="remission">' + EVL.remission + '</option><option value="none">' + EVL.none + '</option></select></div>' +
        '<div class="row"><label for="st-date">' + EVL.when + '</label><br><input type="date" id="st-date" max="' + iso(todayUTC) + '" min="2026-12-20" value="' + iso(todayUTC) + '"></div>' +
        '<div class="row"><a class="btn primary" id="st-save" target="_blank" rel="noopener" href="#">' + EVL.save + '</a><button type="button" id="st-prev">' + EVL.preview + '</button></div><div class="row">' + EVL.note + '</div></div>';
    }
    box.innerHTML = html;
    var cl = document.getElementById('st-clear'); if (cl) cl.onclick = function () { try { localStorage.removeItem('brunoEvents'); } catch (e) {} location.reload(); };
    var op = document.getElementById('st-open'); if (!op) return;
    var kind = document.getElementById('st-kind'), res = document.getElementById('st-res'), dt = document.getElementById('st-date'), sv = document.getElementById('st-save');
    function obj() { var o = { date: dt.value }; if (kind.value === 'response') o.result = res.value; return o; }
    function upd() { document.getElementById('st-resrow').hidden = kind.value !== 'response'; sv.href = saveURL(kind.value, obj()); }
    kind.onchange = upd; res.onchange = upd; dt.oninput = upd; upd();
    op.onclick = function () { document.getElementById('st-form').hidden = false; op.hidden = true; };
    document.getElementById('st-prev').onclick = function () { var p = getPreview() || {}; p[kind.value] = obj(); try { localStorage.setItem('brunoEvents', JSON.stringify(p)); } catch (e) {} location.reload(); };
  }

  /* small seeded RNG so the numbers don't jitter between visits */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function lognorm(r, median, sigma) { var u = r(), v = r(); var z = Math.sqrt(-2 * Math.log(u + 1e-12)) * Math.cos(2 * Math.PI * v); return median * Math.exp(sigma * z); }

  function relapseMode(D, R, De, N, diag, todayUTC, t, ev) {
    document.querySelectorAll('.nr').forEach(function (e) { e.hidden = true; });
    document.querySelectorAll('.rl').forEach(function (e) { e.hidden = false; });
    var dayOf = function (s) { return Math.round((new Date(s + 'T00:00:00Z') - diag) / DAY); };
    var tr = dayOf(ev.relapse.date); if (t < tr) t = tr;
    var r = rng(4918), deaths = [];
    // Each simulated outcome is a death day counted from diagnosis.
    if (ev.comfort) {
      // Prednisone / comfort care only: median ~50 days (CALYPSO), T-cell worse -> median 30-50 days
      var tc = dayOf(ev.comfort.date);
      for (var i = 0; i < 20000; i++) deaths.push(tc + lognorm(r, 30 + 20 * r(), 0.8));
    } else if (ev.rescue) {
      // Rescue chemotherapy: response 50-65% (LOPP/LPP); responders median 180-360 d, non-responders 30-90 d from rescue start
      var ts = dayOf(ev.rescue.date);
      for (var i = 0; i < 20000; i++) {
        var p = 0.5 + 0.15 * r();
        var resp = ev.response ? ev.response.result !== 'none' : r() < p;
        deaths.push(ts + (resp ? lognorm(r, 180 + 180 * r(), 0.7) : lognorm(r, 30 + 60 * r(), 0.7)));
      }
    } else {
      // Relapse only: simulated dogs that relapsed around the same time
      var grp = [];
      [60, 120, 240, 100000].some(function (w) { grp = []; for (var i = 0; i < N; i++) if (R[i] < De[i] && R[i] > D.t0 && Math.abs(R[i] - tr) <= w) grp.push(i); return grp.length >= 400; });
      grp.forEach(function (i) { deaths.push(tr + (De[i] - R[i])); });
    }
    var known = Math.max(t, ev.response && ev.response.result !== 'none' ? dayOf(ev.response.date) : 0);
    var alive = deaths.filter(function (d) { return d > known; });
    if (alive.length < 50) alive = deaths.map(function (d) { return Math.max(d, t + 1); });
    var rem = alive.map(function (d) { return d - t; }), n = rem.length;
    var at = function (k) { return addDays(todayUTC, k); };
    setK('today', dmy(todayUTC)); setK('rlDate', dmy(new Date(ev.relapse.date + 'T00:00:00Z')));
    var wm = tr / 30.44; setK('rlWell', (Math.round(wm * 2) / 2).toString().replace('.5', '½'));
    setK('rlSince', T.since(Math.max(0, t - tr)));
    var age = (todayUTC - Date.UTC(2020, 5, 19)) / DAY / 365.25; setK('age', Math.floor(age) + (age % 1 >= 0.5 ? '½' : ''));
    document.title = T.title;
    setK('rlMed', my(at(q(rem, 0.5)))); setK('rl16', my(at(q(rem, 0.16)))); setK('rl84', my(at(q(rem, 0.84))));
    setK('rl3', pct(mean(function (j) { return rem[j] > 91; }, n) * 100));
    setK('rl6', pct(mean(function (j) { return rem[j] > 182; }, n) * 100));
    setK('rl12', pct(mean(function (j) { return rem[j] > 365; }, n) * 100));
    var nice = function (s) { return dmy(new Date(s + 'T00:00:00Z')); };
    setK('rlStatus', T.statusLine(ev, nice));

    // chart 1: still alive, counted from relapse, with event markers
    var since = alive.map(function (d) { return d - tr; }), elapsed = t - tr;
    var c0 = document.getElementById('ch-since');
    if (c0) {
      var xmax = Math.max(540, Math.ceil((elapsed + 365) / 30) * 30);
      var c = chart(c0, 400, 290, { l: 48, r: 12, t: 16, b: 40 }); axes(c, 0, xmax, 0, 102);
      yGrid(c, [0, 25, 50, 75, 100], pct);
      var xt = []; for (var m = 0; m * 30.44 <= xmax; m += 3) xt.push([m * 30.44, T.mo(m)]); xAxis(c, xt);
      text(c.svg, (c.x0 + c.x1) / 2, 286, T.sinceRel, { anchor: 'middle', size: 12, color: SOFT }); ylabel(c, T.alive);
      var xs = [], ys = []; for (var x = elapsed; x <= xmax; x += 5) { xs.push(x); ys.push(since.filter(function (v) { return v > x; }).length / since.length * 100); }
      path(c, [0, elapsed], [100, 100], { stroke: ORG, 'stroke-width': 3, 'stroke-dasharray': '1 0' });
      path(c, xs, ys, { stroke: ORG, 'stroke-width': 3 });
      var marks = [['relapse', 0]]; ['rescue', 'response', 'comfort'].forEach(function (k) { if (ev[k]) marks.push([k, dayOf(ev[k].date) - tr]); });
      marks.forEach(function (mk, i) {
        el('line', { x1: c.X(mk[1]), x2: c.X(mk[1]), y1: c.y1, y2: c.y0, stroke: TEAL, 'stroke-width': 1 }, c.svg);
        text(c.svg, c.X(mk[1]) + 3, c.y0 - 6 - i * 15, EVL.short[mk[0]], { size: 10, color: TEAL, halo: true });
      });
      el('line', { x1: c.X(elapsed), x2: c.X(elapsed), y1: c.y1, y2: c.y0, stroke: SOFT, 'stroke-dasharray': '2 3' }, c.svg);
      text(c.svg, c.X(elapsed) + 4, c.y1 + 34, T.todayL, { size: 11, color: SOFT, halo: true });
    }
    // chart 2: when, by month from today
    var c2 = document.getElementById('ch-when');
    if (c2) {
      var nb = Math.min(120, Math.ceil(q(rem, 0.95) / 7) + 3);
      var h = smooth(rem, 7, 14, nb), xs = [], ys = [];
      for (var b = 0; b < nb; b++) { xs.push(b * 7 + 3.5); ys.push(h[b] / 7 * 30.44 / n * 100); }
      var pk = 0; for (var b = 1; b < nb; b++) if (ys[b] > ys[pk]) pk = b;
      var ymax = Math.max.apply(null, ys) * 1.3;
      var c = chart(c2, 400, 250, { l: 48, r: 12, t: 16, b: 30 }); axes(c, 0, nb * 7, 0, ymax);
      var step = ymax > 20 ? 10 : ymax > 8 ? 4 : 2, tk = []; for (var v = 0; v < ymax; v += step) tk.push(v); yGrid(c, tk, pct);
      var lo = q(rem, 0.16), hi = q(rem, 0.84), sx = [], sy = [], s0 = []; xs.forEach(function (x, i) { if (x >= lo && x <= hi) { sx.push(x); sy.push(ys[i]); s0.push(0); } });
      area(c, sx, s0, sy, { fill: ORG, 'fill-opacity': 0.18 });
      path(c, xs, ys, { stroke: ORG, 'stroke-width': 2.5 });
      var mt = []; for (var k = 0; k <= nb * 7; k += 30.44 * (nb * 7 > 500 ? 3 : 1)) mt.push([k, mys(at(k))]); xAxis(c, mt.filter(function (v, i) { return i % 2 === 0; }));
      ylabel(c, T.perMonth);
      dot(c, xs[pk], ys[pk], ORG, 5);
      text(c.svg, c.X(xs[pk]) + 10, c.Y(ys[pk]) + 4, T.mostLikely(my(at(xs[pk])), pct1(ys[pk])), { size: 10.5, halo: true });
      text(c.svg, c.X((lo + hi) / 2), c.Y(ymax * 0.08), T.window68, { anchor: 'middle', size: 10, color: ORG, bold: true, va: 'bottom', halo: true });
    }
  }

  /* ---------- tiny SVG chart helper ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function text(svg, x, y, str, o) {
    o = o || {}; o.size = (o.size || 12) * 1.15; var lines = String(str).split('\n');
    var t = el('text', { x: x, y: y, 'font-size': o.size || 12, fill: o.color || INK, 'text-anchor': o.anchor || 'start', 'font-weight': o.bold ? 600 : 400, 'font-family': 'Barlow, sans-serif' }, svg);
    var lh = (o.size || 12) * 1.2, dy0 = o.va === 'bottom' ? -(lines.length - 1) * lh : o.va === 'middle' ? -(lines.length - 1) * lh / 2 : 0;
    lines.forEach(function (ln, i) { var s = el('tspan', { x: x, dy: i === 0 ? dy0 : lh }, t); s.textContent = ln; });
    if (o.halo) { t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', '#fff'); t.setAttribute('stroke-width', 4); t.setAttribute('stroke-linejoin', 'round'); }
    return t;
  }
  function chart(container, W, H, m) {
    container.innerHTML = '';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img' }, null);
    container.appendChild(svg);
    return { svg: svg, x0: m.l, x1: W - m.r, y0: H - m.b, y1: m.t };
  }
  function axes(c, xmin, xmax, ymin, ymax) {
    c.X = function (v) { return c.x0 + (v - xmin) / (xmax - xmin) * (c.x1 - c.x0); };
    c.Y = function (v) { return c.y0 - (v - ymin) / (ymax - ymin) * (c.y0 - c.y1); };
  }
  function yGrid(c, ticks, fmt) {
    ticks.forEach(function (v) { el('line', { x1: c.x0, x2: c.x1, y1: c.Y(v), y2: c.Y(v), stroke: GRID }, c.svg); text(c.svg, c.x0 - 6, c.Y(v) + 4, fmt(v), { anchor: 'end', size: 11, color: SOFT }); });
  }
  function xAxis(c, ticks) {
    el('line', { x1: c.x0, x2: c.x1, y1: c.y0, y2: c.y0, stroke: '#c2c2c2' }, c.svg);
    ticks.forEach(function (tk) { el('line', { x1: c.X(tk[0]), x2: c.X(tk[0]), y1: c.y0, y2: c.y0 + 4, stroke: '#c2c2c2' }, c.svg); if (tk[1] !== '') text(c.svg, c.X(tk[0]), c.y0 + 17, tk[1], { anchor: 'middle', size: 11, color: SOFT }); });
  }
  function ylabel(c, str) { var t = text(c.svg, 0, 0, str, { anchor: 'middle', size: 11, color: SOFT }); t.setAttribute('transform', 'translate(12,' + (c.y0 + c.y1) / 2 + ') rotate(-90)'); }
  function path(c, xs, ys, attrs) { var d = xs.map(function (x, i) { return (i ? 'L' : 'M') + c.X(x).toFixed(1) + ',' + c.Y(ys[i]).toFixed(1); }).join(''); attrs.d = d; attrs.fill = attrs.fill || 'none'; return el('path', attrs, c.svg); }
  function area(c, xs, ylo, yhi, attrs) { var d = xs.map(function (x, i) { return (i ? 'L' : 'M') + c.X(x).toFixed(1) + ',' + c.Y(yhi[i]).toFixed(1); }).join(''); for (var i = xs.length - 1; i >= 0; i--) d += 'L' + c.X(xs[i]).toFixed(1) + ',' + c.Y(ylo[i]).toFixed(1); attrs.d = d + 'Z'; return el('path', attrs, c.svg); }
  function dot(c, x, y, col, r, hollow) { return el('circle', { cx: c.X(x), cy: c.Y(y), r: r || 4.5, fill: hollow ? '#fff' : col, stroke: hollow ? col : '#fff', 'stroke-width': hollow ? 2 : 1.5 }, c.svg); }
  function yearTicks(start, days) { var out = [], y0 = start.getUTCFullYear(); for (var y = y0 + 1; y <= y0 + 20; y++) { var d = (Date.UTC(y, 0, 1) - start.getTime()) / DAY; if (d > days) break; out.push([d, String(y)]); } return out; }

  Promise.all([fetch('/dog-walking/bruno-data.json').then(function (r) { return r.json(); }), loadEvents()]).then(function (a) { run(a[0], a[1]); }).catch(function (e) { console.error(e); });

  function run(D, status) {
    var R = dec(D.rel), De = dec(D.death), N = D.n;
    var diag = new Date(D.diag + 'T00:00:00Z');
    var now = new Date(); var todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    var t = Math.max(D.t0, Math.floor((todayUTC - diag) / DAY));
    var preview = getPreview(); var saved = status || {};
    var ev = {}; EVENTS.forEach(function (k) { if (saved[k]) ev[k] = saved[k]; else if (preview && preview[k]) ev[k] = preview[k]; });
    statusUI(saved, preview, todayUTC);
    if (ev.relapse) { relapseMode(D, R, De, N, diag, todayUTC, t, ev); return; }
    var idx = []; for (var i = 0; i < N; i++) if (R[i] > t && De[i] > t) idx.push(i);
    var n = idx.length;
    if (n < 300) { document.querySelectorAll('.live-only').forEach(function (e) { e.style.display = 'none'; }); return; }
    var rem = idx.map(function (i) { return De[i] - t; });
    var relI = idx.filter(function (i) { return R[i] < De[i]; });
    var at = function (k) { return addDays(todayUTC, k); };

    var S = {};
    S.today = dmy(todayUTC);
    var age = (todayUTC - Date.UTC(2020, 5, 19)) / DAY / 365.25; S.age = Math.floor(age) + (age % 1 >= 0.5 ? '½' : '');
    var months = t / 30.44; S.months = (Math.round(months * 2) / 2).toString().replace('.5', '½');
    S.popFrac = D.fracT0 * n / N * 100;
    S.popAlive = D.pop[Math.min(D.pop.length - 1, Math.round(t / D.popStep))];
    S.alive1 = mean(function (j) { return rem[j] > 365; }, n) * 100;
    S.alive2 = mean(function (j) { return rem[j] > 730; }, n) * 100;
    S.pRel = relI.length / n * 100; S.pNo = 100 - S.pRel;
    S.rel6 = relI.filter(function (i) { return R[i] <= t + 182; }).length / n * 100;
    var relT = relI.map(function (i) { return R[i] - t; });
    S.relMed = at(q(relT, 0.5)); S.rel90 = at(q(relT, 0.9));
    var med = q(rem, 0.5), q16 = q(rem, 0.16), q84 = q(rem, 0.84);
    function neverIfNormal(k) { var a = 0, b = 0; for (var j = 0; j < n; j++) { var i = idx[j]; if (R[i] > t + k && De[i] > t + k) { a++; if (R[i] >= De[i]) b++; } } return a ? b / a * 100 : NaN; }
    function cumRel(k) { var s = 0; for (var j = 0; j < relI.length; j++) if (R[relI[j]] <= t + k) s++; return s / n * 100; }
    S.neverNow = neverIfNormal(0);

    // milestone rows: +3 mo, +6 mo, next two diagnosis anniversaries
    var rows = [{ k: 91, label: dmy(at(91)), sub: T.in3 }, { k: 182, label: dmy(at(182)), sub: T.in6 }];
    var yrs = Math.floor(t / 365.25) + 1, added = 0;
    while (added < 2) { var ad = new Date(Date.UTC(diag.getUTCFullYear() + yrs, diag.getUTCMonth(), diag.getUTCDate())); var k = Math.round((ad - todayUTC) / DAY); if (k > 200) { rows.push({ k: k, label: dmy(ad), sub: T.anniv(yrs), years: yrs }); added++; } yrs++; }
    rows.forEach(function (r) { r.cum = cumRel(r.k); r.never = neverIfNormal(r.k); });
    var big = rows.filter(function (r) { return r.years && r.never >= 50; })[0] || rows[rows.length - 1];
    big.big = true;
    S.msDate = big.label; S.msYears = big.years; S.msNever = big.never;

    // paths
    var remA = relI.map(function (i) { return De[i] - t; }), remB = idx.filter(function (i) { return R[i] >= De[i]; }).map(function (i) { return De[i] - t; });
    var nA = Math.min(160, Math.ceil(q(remA, 0.92) / 7) + 2);
    var hA = smooth(remA, 7, 21, nA), pkA = 0; for (var b = 1; b < nA; b++) if (hA[b] > hA[pkA]) pkA = b;
    var perMonthA = function (v) { return v / 7 * 30.44 / remA.length * 100; };
    S.peakA = at(pkA * 7 + 3.5); S.peakApct = perMonthA(hA[pkA]);
    S.a16 = at(q(remA, 0.16)); S.a84 = at(q(remA, 0.84));
    var y1B = remB.filter(function (v) { return v <= 365; }).length / remB.length * 100;
    var laterB = []; for (var yy = 1; yy < 6; yy++) laterB.push(remB.filter(function (v) { return v > 365 * yy && v <= 365 * (yy + 1); }).length / remB.length * 100);
    S.bFirst = y1B; S.bAvg = laterB.reduce(function (a, b) { return a + b; }, 0) / laterB.length;
    S.b16 = at(q(remB, 0.16)); S.b84 = at(q(remB, 0.84));

    /* ---- text ---- */
    setK('today', S.today);
    setK('months', S.months); setK('age', S.age);
    setK('popFrac', pct(S.popFrac)); setK('popAhead', pct(100 - S.popFrac));
    setK('popAlive', pct(S.popAlive));
    setK('alive1', pct(S.alive1)); setK('alive2', pct(S.alive2));
    setK('date1y', my(at(365)));
    setK('pRel', pct(S.pRel)); setK('pNo', pct(S.pNo));
    setK('relSentence', T.relS(pct(S.pRel), S.pRel));
    setK('rel6', pct(S.rel6)); setK('date6', my(at(182)));
    setK('relMed', my(S.relMed)); setK('rel90', my(S.rel90));
    setK('msDate', S.msDate); setK('msYears', S.msYears); setK('msNever', pct(S.msNever));
    setK('neverNow', pct(S.neverNow));
    setK('peakA', my(S.peakA)); setK('peakApct', pct1(S.peakApct));
    setK('a16', my(S.a16)); setK('a84', my(S.a84));
    setK('bFirst', pct(S.bFirst)); setK('bAvg', pct(S.bAvg));
    setK('b16', my(S.b16)); setK('b84', my(S.b84));
    setK('med', my(at(med))); setK('q16', my(at(q16))); setK('q84', my(at(q84)));

    var tb = document.getElementById('ms-rows');
    if (tb) {
      tb.innerHTML = rows.map(function (r) {
        var nev = r.big && r.never >= 50 ? T.coin(pct(r.never)) : T.neverRow(pct(r.never));
        return '<tr' + (r.big ? ' class="goal"' : '') + '><td>' + r.label + '<small>' + r.sub + (r.big ? ' · ' + T.bigMs : '') + '</small></td><td>~' + pct(r.cum) + '</td><td>' + nev + '</td></tr>';
      }).join('');
    }

    /* ---- charts ---- */
    // 1. today
    var c1el = document.getElementById('ch-today');
    if (c1el) {
      var xmax = Math.max(1460, Math.ceil((t + 1095) / 365) * 365);
      var c = chart(c1el, 400, 300, { l: 48, r: 12, t: 22, b: 40 }); axes(c, 0, xmax, 0, 108);
      yGrid(c, [0, 25, 50, 75, 100], pct);
      var xt = []; for (var yv = 0; yv * 365 <= xmax; yv++) xt.push([yv * 365, T.yr(yv)]); xAxis(c, xt);
      text(c.svg, (c.x0 + c.x1) / 2, 296, T.sinceDx, { anchor: 'middle', size: 12, color: SOFT }); ylabel(c, T.stillAlive);
      var px = [], py = []; for (var k = 0; k < D.pop.length && k * D.popStep <= xmax; k++) { px.push(k * D.popStep); py.push(D.pop[k]); }
      path(c, px, py, { stroke: GRAY, 'stroke-width': 2.5 });
      var bx = [], by = []; for (var x = t; x <= xmax; x += 7) { bx.push(x); var cnt = 0; for (var j = 0; j < n; j++) if (De[idx[j]] > x) cnt++; by.push(cnt / n * 100); }
      path(c, bx, by, { stroke: TEAL, 'stroke-width': 3 });
      el('line', { x1: c.X(t), x2: c.X(t), y1: c.y1, y2: c.y0, stroke: SOFT, 'stroke-dasharray': '2 3' }, c.svg);
      text(c.svg, c.X(t), 14, T.today, { anchor: 'middle', size: 11, color: SOFT, halo: true });
      dot(c, t, S.popAlive, GRAY);
      text(c.svg, c.X(t) - 8, c.Y(10), T.allHere(pct(S.popAlive)), { anchor: 'end', size: 10.5, color: GRAY, halo: true });
      dot(c, t + 365, S.alive1, TEAL);
      text(c.svg, Math.min(c.x1, c.X(t + 365) + 10), c.Y(Math.min(98, S.alive1 + 30)), T.likeBruno(pct(S.alive1)), { anchor: c.X(t + 365) + 120 > c.x1 ? 'end' : 'start', size: 11.5, color: TEAL, bold: true, halo: true });
      text(c.svg, c.x1, c.Y(py[py.length - 1] + 6), T.allDogs, { anchor: 'end', size: 10.5, color: GRAY, halo: true });
      c.svg.setAttribute('aria-label', T.likeBruno(pct(S.alive1)).replace(/\n/g, ' '));
    }
    // 2. relapse (out of 100)
    var H4 = 1461;
    var c2el = document.getElementById('ch-relapse');
    if (c2el) {
      var c = chart(c2el, 400, 300, { l: 48, r: 12, t: 12, b: 30 }); axes(c, 0, H4, 0, 100);
      var xs = [], ys = [], zeros = [], hund = []; for (var k = 0; k <= H4; k += 7) { xs.push(k); ys.push(cumRel(k)); zeros.push(0); hund.push(100); }
      area(c, xs, ys, hund, { fill: TEAL, 'fill-opacity': 0.14 });
      area(c, xs, zeros, ys, { fill: ORG, 'fill-opacity': 0.85 });
      yGrid(c, [0, 25, 50, 75, 100], function (v) { return v; });
      xAxis(c, yearTicks(todayUTC, H4)); ylabel(c, T.outOf100);
      rows.forEach(function (r) { if (r.k > H4) return; dot(c, r.k, r.cum, ORG, 4, true); text(c.svg, c.X(r.k), c.Y(r.cum) - 10, Math.round(r.cum) + '\n' + mys(at(r.k)), { anchor: 'middle', size: 10, va: 'bottom', halo: true }); });
      var last = ys[ys.length - 1];
      text(c.svg, c.x1 - 6, c.Y(last / 2), T.relapsed(Math.round(last)), { anchor: 'end', size: 12, color: '#fff', bold: true, va: 'middle' });
      text(c.svg, c.x1 - 6, c.Y(96), T.noRelapseBy(at(H4).getUTCFullYear(), Math.round(100 - last)), { anchor: 'end', size: 12, color: TEAL, bold: true });
    }
    // 3. odds
    var c3el = document.getElementById('ch-odds');
    if (c3el) {
      var c = chart(c3el, 400, 300, { l: 48, r: 12, t: 14, b: 30 }); axes(c, 0, H4, 0, 102);
      yGrid(c, [0, 25, 50, 75, 100], pct); xAxis(c, yearTicks(todayUTC, H4)); ylabel(c, T.neverBack);
      var xs = [], ys = []; for (var k = 0; k <= H4; k += 14) { var v = neverIfNormal(k); if (!isNaN(v)) { xs.push(k); ys.push(v); } }
      path(c, xs, ys, { stroke: TEAL, 'stroke-width': 3 });
      dot(c, 0, S.neverNow, TEAL); text(c.svg, c.X(0) + 6, c.Y(S.neverNow) + 18, T.now(pct(S.neverNow)), { size: 10.5, halo: true });
      rows.forEach(function (r) { if (r.k > H4) return; dot(c, r.k, r.never, TEAL, r.big ? 6.5 : 4); text(c.svg, c.X(r.k) + 6, c.Y(r.never) + (r.big ? 22 : 16), r.big ? pct(r.never) + '\n' + r.label : pct(r.never), { size: r.big ? 11.5 : 10.5, bold: r.big, halo: true }); });
    }
    // 4. paths
    var c4el = document.getElementById('ch-pathA');
    if (c4el) {
      var c = chart(c4el, 400, 230, { l: 48, r: 12, t: 26, b: 30 });
      var xs = [], ys = []; for (var b = 0; b < nA; b++) { xs.push(b * 7 + 3.5); ys.push(perMonthA(hA[b])); }
      var ymax = Math.max.apply(null, ys) * 1.25; axes(c, 0, nA * 7, 0, ymax);
      var step = ymax > 8 ? 2 : 1, tk = []; for (var v = 0; v < ymax; v += step) tk.push(v); yGrid(c, tk, pct);
      var lo = q(remA, 0.16), hi = q(remA, 0.84), sx = [], sy = [], s0 = []; xs.forEach(function (x, i) { if (x >= lo && x <= hi) { sx.push(x); sy.push(ys[i]); s0.push(0); } });
      area(c, sx, s0, sy, { fill: ORG, 'fill-opacity': 0.18 });
      path(c, xs, ys, { stroke: ORG, 'stroke-width': 2.5 });
      xAxis(c, yearTicks(todayUTC, nA * 7)); ylabel(c, T.perMonth);
      text(c.svg, 8, 16, T.pathA(pct(S.pRel)), { size: 13, bold: true });
      dot(c, pkA * 7 + 3.5, ys[pkA], ORG, 5);
      text(c.svg, c.X(pkA * 7 + 3.5) + 10, c.Y(ys[pkA]) + 4, T.mostLikely(my(S.peakA), pct1(S.peakApct)), { size: 10.5, halo: true });
      text(c.svg, c.X((lo + hi) / 2), c.Y(ymax * 0.1), T.window68, { anchor: 'middle', size: 10, color: ORG, bold: true, va: 'bottom', halo: true });
    }
    var c5el = document.getElementById('ch-pathB');
    if (c5el && remB.length > 30) {
      var c = chart(c5el, 400, 230, { l: 48, r: 12, t: 26, b: 30 });
      var HB = Math.ceil(q(remB, 0.99) / 30) * 30, nB = Math.ceil(HB / 30);
      var hB = smooth(remB, 30, 90, nB), xs = [], ys = [];
      for (var b = 0; b < nB; b++) { xs.push(b * 30 + 15); ys.push(hB[b] / 30 * 365.25 / remB.length * 100); }
      var ymax = Math.max(Math.max.apply(null, ys) * 1.5, 5); axes(c, 0, HB, 0, ymax);
      var tk = []; for (var v = 0; v < ymax; v += 5) tk.push(v); yGrid(c, tk, pct);
      var lo = q(remB, 0.16), hi = q(remB, 0.84), sx = [], sy = [], s0 = []; xs.forEach(function (x, i) { if (x >= lo && x <= hi) { sx.push(x); sy.push(ys[i]); s0.push(0); } });
      area(c, sx, s0, sy, { fill: TEAL, 'fill-opacity': 0.18 });
      path(c, xs, ys, { stroke: TEAL, 'stroke-width': 2.5 });
      var yt = yearTicks(todayUTC, HB).filter(function (v, i) { return i % 2 === 0; }); xAxis(c, yt); ylabel(c, T.perYear);
      text(c.svg, 8, 16, T.pathB(pct(S.pNo)), { size: 13, bold: true });
      text(c.svg, c.X(HB * 0.62), c.Y(ymax * 0.97), T.flat(pct(S.bFirst), pct(S.bAvg)), { anchor: 'middle', size: 10.5, halo: true });
      text(c.svg, c.X((lo + hi) / 2), c.Y(ymax * 0.1), T.window68, { anchor: 'middle', size: 10, color: TEAL, bold: true, va: 'bottom', halo: true });
    }
  }
})();
