// Fun facts: a lightweight spinning globe (d3-geo on a canvas, no WebGL),
// with a 3D-looking teal pin on every place I've been.
// Drag to spin, scroll or pinch to zoom; hover or tap a pin or a country for its name.
// Countries I've been to are teal, the ones I want to visit are gold.
import { geoOrthographic, geoPath, geoDistance, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

const el = document.getElementById('globe');
if (el) {
  const places = [
    ["East Hampton",40.963,-72.185],["New York",40.713,-74.006],["Boston",42.36,-71.059],["Albany",42.653,-73.756],
    ["Binghamton",42.099,-75.918],["Rochester",43.157,-77.609],["Syracuse",43.049,-76.147],["Washington",38.907,-77.037],
    ["Berlin, NH",44.469,-71.185],["Lakewood, PA",41.853,-75.379],["Orlando",28.538,-81.379],["San Francisco",37.775,-122.419],
    ["McAllen",26.204,-98.23],["Montreal",45.502,-73.567],["St-Tite",46.728,-72.565],["San Juan",18.466,-66.106],
    ["Mexico City",19.433,-99.133],["Tampico",22.233,-97.861],["Monterrey",25.686,-100.316],["Guadalajara",20.66,-103.35],
    ["Puebla",19.041,-98.206],["Santiago de Querétaro",20.589,-100.39],["San Miguel de Allende",20.914,-100.744],
    ["Veracruz",19.173,-96.134],["Córdoba",18.884,-96.935],["Orizaba",18.851,-97.1],["Álamo",20.917,-97.678],
    ["El Naranjo",22.523,-99.326],["Cascada de Tamul",21.802,-99.18],["Xilitla",21.385,-98.99],
    ["Paris",48.857,2.352],["Saarbrücken",49.24,6.997],["Bern",46.948,7.447],["Como",45.808,9.085],["Milan",45.464,9.19],["Rome",41.903,12.496]
  ].map(([name, lat, lng]) => ({ name, lat, lng }));



  const visited = new Set(['840', '124', '484', '630', '250', '276', '756', '380', '336']);
  const wishlist = new Set(['156', '356', '076', '410', '158', '818', '392']);
  const C = { ocean1: '#eef8f5', ocean2: '#c9e2dc', land: '#fbfaf7', been: '#8fcfc1', want: '#f1cd86', border: 'rgba(120,150,142,.55)', pin: '#2e7d72', pinDark: '#1b544c', pinLight: '#7cc4b6' };

  const canvas = document.createElement('canvas');
  const tip = document.createElement('span');
  tip.className = 'globe-tip globe-float';
  el.append(canvas, tip);
  const ctx = canvas.getContext('2d');
  const proj = geoOrthographic().clipAngle(90).precision(0.4);
  const path = geoPath(proj, ctx);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let countries = [], W = 0, H = 0, R = 0, R0 = 0, zoom = 1, rot = [55, -28, 0], spinning = !reduce, visible = false, dirty = true;

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = el.clientWidth; H = el.clientHeight; R0 = Math.min(W, H) / 2 - 18; R = R0 * zoom;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    proj.scale(R).translate([W / 2, H / 2]);
    dirty = true;
  }

  // a map push-pin like the teal ones on a cork board: flat cap, narrow waist,
  // flared collar, short metal needle. Tip sits on the place.
  function drawPin(x, y, fade) {
    const s = Math.max(.8, R0 / 190) * Math.min(1.4, Math.sqrt(zoom) * .9 + .1);
    ctx.globalAlpha = fade;
    const shade = (x0, x1) => {               // left-to-right cylinder shading
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, C.pinDark); g.addColorStop(.35, C.pinLight); g.addColorStop(.6, C.pin); g.addColorStop(1, C.pinDark);
      return g;
    };
    // needle
    ctx.strokeStyle = '#9aa5a3'; ctx.lineWidth = 1.1 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 5 * s); ctx.stroke();
    // collar
    const cy = y - 5 * s;
    ctx.fillStyle = shade(x - 3 * s, x + 3 * s);
    ctx.beginPath(); ctx.ellipse(x, cy, 3 * s, 1.1 * s, 0, 0, 7); ctx.fill();
    // body: collar -> waist -> under the cap
    const wy = y - 10.5 * s, ty = y - 13.5 * s;
    ctx.beginPath();
    ctx.moveTo(x - 2.6 * s, cy);
    ctx.quadraticCurveTo(x - 1.3 * s, cy - 2.5 * s, x - 1.3 * s, wy);
    ctx.quadraticCurveTo(x - 1.3 * s, ty + 1 * s, x - 4.4 * s, ty);
    ctx.lineTo(x + 4.4 * s, ty);
    ctx.quadraticCurveTo(x + 1.3 * s, ty + 1 * s, x + 1.3 * s, wy);
    ctx.quadraticCurveTo(x + 1.3 * s, cy - 2.5 * s, x + 2.6 * s, cy);
    ctx.closePath();
    ctx.fillStyle = shade(x - 4.4 * s, x + 4.4 * s); ctx.fill();
    // cap rim and flat top
    ctx.fillStyle = shade(x - 4.4 * s, x + 4.4 * s);
    ctx.beginPath(); ctx.ellipse(x, ty, 4.4 * s, 1.5 * s, 0, 0, 7); ctx.fill();
    const tg = ctx.createRadialGradient(x - 1.5 * s, ty - .8 * s, .3 * s, x, ty - .5 * s, 4.4 * s);
    tg.addColorStop(0, '#a9ddd2'); tg.addColorStop(1, C.pin);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.ellipse(x, ty - .6 * s, 4.1 * s, 1.3 * s, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    return [x, y - 9 * s, 5.5 * s];
  }

  let hits = [];
  function setZoom(z) {
    zoom = Math.max(1, Math.min(8, z)); R = R0 * zoom; proj.scale(R); dirty = true;
    zin.disabled = zoom >= 8; zout.disabled = zoom <= 1;
  }

  function draw() {
    proj.rotate(rot);
    ctx.clearRect(0, 0, W, H);
    // ocean
    ctx.save();
    const og = ctx.createRadialGradient(W / 2 - R * .35, H / 2 - R * .4, R * .1, W / 2, H / 2, R);
    og.addColorStop(0, C.ocean1); og.addColorStop(1, C.ocean2);
    ctx.fillStyle = og; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    ctx.restore();
    // countries
    for (const f of countries) {
      ctx.beginPath(); path(f);
      ctx.fillStyle = visited.has(f.id) ? C.been : wishlist.has(f.id) ? C.want : C.land;
      ctx.fill();
    }
    ctx.beginPath(); for (const f of countries) path(f);
    ctx.strokeStyle = C.border; ctx.lineWidth = .6; ctx.stroke();
    // shading so the sphere reads as round
    const sg = ctx.createRadialGradient(W / 2 - R * .3, H / 2 - R * .35, R * .2, W / 2, H / 2, R * 1.02);
    sg.addColorStop(0, 'rgba(255,255,255,.18)'); sg.addColorStop(.7, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(20,50,45,.22)');
    ctx.fillStyle = sg; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    // pins, back to front
    const center = [-rot[0], -rot[1]];
    hits = places.map(p => ({ p, d: geoDistance([p.lng, p.lat], center) }))
      .filter(o => o.d < Math.PI / 2 - .02)
      .map(o => ({ ...o, xy: proj([o.p.lng, o.p.lat]) }))
      .sort((a, b) => a.xy[1] - b.xy[1])
      .map(o => ({ p: o.p, head: drawPin(o.xy[0], o.xy[1], Math.min(1, (Math.PI / 2 - o.d) / .25)) }));
  }

  let last = 0;
  function frame(t) {
    if (visible) {
      if (spinning && !dragging) { rot[0] += (last ? Math.min(t - last, 50) : 16) * 0.006; dirty = true; }
      if (dirty && countries.length) { draw(); dirty = false; }
    }
    last = t;
    requestAnimationFrame(frame);
  }

  // zoom: wheel / trackpad pinch, two-finger pinch, and +/- buttons
  const zbox = document.createElement('div'); zbox.className = 'globe-zoom';
  const zin = document.createElement('button'), zout = document.createElement('button');
  zin.type = zout.type = 'button'; zin.textContent = '+'; zout.textContent = '−';
  zin.setAttribute('aria-label', 'Zoom in'); zout.setAttribute('aria-label', 'Zoom out');
  zin.onclick = () => { spinning = false; setZoom(zoom * 1.5); };
  zout.onclick = () => setZoom(zoom / 1.5);
  zbox.append(zin, zout); el.append(zbox);
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); spinning = false; tip.style.opacity = 0;
    setZoom(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025)));
  }, { passive: false });
  const touches = new Map(); let pinch0 = 0, zoom0 = 1;
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { pinch0 = spread(); zoom0 = zoom; dragging = false; }
  });
  canvas.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch0) { spinning = false; moved = true; setZoom(zoom0 * spread() / pinch0); }
  });
  const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);

  // drag to spin
  let dragging = false, moved = false, sx = 0, sy = 0, r0 = rot.slice();
  canvas.addEventListener('pointerdown', e => { if (touches.size > 1) return; dragging = true; moved = false; sx = e.clientX; sy = e.clientY; r0 = rot.slice(); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (dragging && touches.size < 2) {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; spinning = false; tip.style.opacity = 0; }
      const k = 75 / R;  // spins slower when zoomed in
      rot = [r0[0] + dx * k, Math.max(-70, Math.min(70, r0[1] - dy * k)), 0];
      dirty = true;
    } else if (e.pointerType === 'mouse') label(e);
  });
  canvas.addEventListener('pointerup', e => { dragging = false; if (!moved) label(e, true); });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.style.opacity = 0; });

  function label(e, tap) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let text = '';
    for (let i = hits.length - 1; i >= 0; i--) {
      const [hx, hy, r] = hits[i].head;
      if ((x - hx) ** 2 + (y - hy) ** 2 <= (r + (tap ? 8 : 3)) ** 2) { text = hits[i].p.name; break; }
    }
    if (!text && (x - W / 2) ** 2 + (y - H / 2) ** 2 < R * R) {  // inside the sphere
      const ll = proj.invert([x, y]);
      const f = ll && countries.find(f => geoContains(f, ll));
      if (f) text = f.properties.name + (visited.has(f.id) ? ' · been' : wishlist.has(f.id) ? ' · want to go' : '');
    }
    tip.textContent = text;
    tip.style.opacity = text ? 1 : 0;
    tip.style.left = x + 'px'; tip.style.top = (y - 14) + 'px';
    canvas.style.cursor = text ? 'pointer' : 'grab';
    if (tap && text && spinning) spinning = false;
  }

  // only load the map and animate while the globe is on screen
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !countries.length && !el.dataset.loading) {
      el.dataset.loading = 1;
      fetch(new URL('countries.json', import.meta.url)).then(r => r.json()).then(t => {
        countries = feature(t, t.objects.countries).features;
        dirty = true;
      });
    }
  }, { rootMargin: '400px' }).observe(el);

  new ResizeObserver(size).observe(el);
  size();
  requestAnimationFrame(frame);
}
