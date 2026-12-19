// Fun facts: a lightweight spinning globe (d3-geo on a canvas, no WebGL),
// with a 3D-looking teal pin on every place I've been.
// Drag to spin; click the globe, then scroll to zoom (or pinch, or use +/-). City names show next to pins wherever they fit;
// hover or tap a pin or a country for any name that's hidden.
// Earth palette: blue sea, gray land = not yet, light green = a country I've been to,
// darker green = the states/regions I've been to, gold = planning to go, pale gold = someday.
import { geoOrthographic, geoPath, geoDistance, geoContains, geoCentroid, geoBounds, geoArea } from 'd3-geo';
import { feature } from 'topojson-client';

const el = document.getElementById('globe');
if (el) {
  const places = [
    ["East Hampton",40.963,-72.185],["New York",40.713,-74.006],["Boston",42.36,-71.059],["Albany",42.653,-73.756],
    ["Binghamton",42.099,-75.918],["Rochester",43.157,-77.609],["Syracuse",43.049,-76.147],["Washington",38.907,-77.037],
    ["Berlin",44.469,-71.185],["Lakewood",41.853,-75.379],["Orlando",28.538,-81.379],["San Francisco",37.775,-122.419],
    ["McAllen",26.204,-98.23],["Montreal",45.502,-73.567],["St-Tite",46.728,-72.565],["San Juan",18.466,-66.106],
    ["Mexico City",19.433,-99.133],["Tampico",22.233,-97.861],["Monterrey",25.686,-100.316],["Guadalajara",20.66,-103.35],
    ["Puebla",19.041,-98.206],["Santiago de Querétaro",20.589,-100.39],["San Miguel de Allende",20.914,-100.744],
    ["Veracruz",19.173,-96.134],["Córdoba",18.884,-96.935],["Orizaba",18.851,-97.1],["Álamo",20.917,-97.678],
    ["El Naranjo",22.523,-99.326],["Cascada de Tamul",21.802,-99.18],["Xilitla",21.385,-98.99],
    ["Cancún",21.161,-86.851],
    ["Playa del Carmen",20.629,-87.073],
    ["College Park",38.981,-76.937],
    ["Allentown",40.608,-75.49],
    ["Windsor",40.243,-74.586],
    ["Newark",40.736,-74.172],
    ["East Rutherford",40.834,-74.097],
    ["New London",41.356,-72.1],
    ["Montauk",41.035,-71.954],
    ["Amagansett",40.974,-72.144],
    ["Sag Harbor",40.998,-72.293],
    ["Wainscott",40.957,-72.243],
    ["Sagaponack",40.924,-72.27],
    ["Bridgehampton",40.938,-72.301],
    ["Water Mill",40.92,-72.343],
    ["Southampton",40.884,-72.39],
    ["Hampton Bays",40.869,-72.518],
    ["Riverhead",40.917,-72.662],
    ["Patchogue",40.766,-73.015],
    ["Farmingville",40.831,-73.03],
    ["Bay Shore",40.725,-73.245],
    ["Brentwood",40.781,-73.246],
    ["West Islip",40.706,-73.306],
    ["Flushing",40.767,-73.833],
    ["Oceanside",40.639,-73.64],
    ["Haines Falls",42.197,-74.098],
    ["Mountain View",37.386,-122.084],
    ["San Mateo",37.563,-122.326],
    ["Tannersville",41.045,-75.306],
    ["San Luis Potosí",22.156,-100.986],
    ["Paris",48.857,2.352],["Saarbrücken",49.24,6.997],["Bern",46.948,7.447],["Como",45.808,9.085],["Milan",45.464,9.19],["Rome",41.903,12.496]
  ].map(([name, lat, lng]) => ({ name, lat, lng }));



  // label priority: these names win space first when labels would collide
  const rank = ['East Hampton', 'New York', 'Mexico City', 'Tampico', 'Paris', 'Rome', 'San Francisco', 'Montreal',
    'Boston', 'Washington', 'Guadalajara', 'Monterrey', 'Milan', 'Bern', 'Orlando', 'San Juan', 'Puebla', 'Veracruz'];
  places.forEach(p => { const i = rank.indexOf(p.name); p.rank = i < 0 ? 100 : i; });

  // the best cities to visit in each country on my want-to-visit list (gold pins);
  // the first city of each country gets label priority over the others
  // cities for about a week in each country on my want-to-visit list (gold pins)
  const wantCities = [
    ['Tokyo', 35.681, 139.767], ['Osaka', 34.694, 135.502],      // Japan: Tokyo + Osaka (Kyoto as a day trip)
    ['Seoul', 37.567, 126.978], ['Busan', 35.180, 129.076],       // South Korea: 2.5 h apart by KTX
    ['Taipei', 25.033, 121.565],                                   // Taiwan: a week in Taipei with day trips
    ['Beijing', 39.904, 116.407], ['Shanghai', 31.230, 121.474],  // China: 4.5 h apart by high-speed rail
    ['Delhi', 28.614, 77.209], ['Agra', 27.176, 78.008],          // India: Delhi + the Taj Mahal
    ['Cairo', 30.044, 31.236], ['Luxor', 25.687, 32.640],         // Egypt: pyramids + temples, overnight sleeper train
    ['Rio de Janeiro', -22.907, -43.173],                          // Brazil: Iguazu is a ~22 h bus, so just Rio
    ['Quito', -0.180, -78.468],
    ['Medellín', 6.244, -75.581],
    ['Madrid', 40.417, -3.704], ['Valencia', 39.470, -0.376], ['Toledo', 39.857, -4.024],
    ['Vienna', 48.208, 16.373],                                    // Austria: Dec 26-28
    ['Budapest', 47.498, 19.040],                                  // Hungary: a few days from Madrid
    ['Accra', 5.603, -0.187], ['Cape Coast', 5.106, -1.247],      // Ghana: Accra + the Cape Coast castles
    ['Hanoi', 21.028, 105.854], ['Ho Chi Minh City', 10.776, 106.701], // Vietnam: north to south by train
    ['Singapore', 1.290, 103.852],                                 // a stopover on the way home from Asia
    // later trips, each on its own
    ['Istanbul', 41.008, 28.978],                                  // Turkey: a free stopover on the way to India
    ['Cusco', -13.532, -71.968], ['Lima', -12.046, -77.043],      // Peru: Cusco/Machu Picchu + Lima
    ['Buenos Aires', -34.604, -58.382],                            // Argentina: a week in Buenos Aires
    ['Yogyakarta', -7.797, 110.371], ['Ubud', -8.507, 115.263],   // Indonesia: Java + Bali
    ['Sydney', -33.869, 151.209], ['Melbourne', -37.814, 144.963], // Australia
    ['Amsterdam', 52.370, 4.895]                                   // Netherlands: my top place-to-live match
  ];
  const firsts = new Set(['Tokyo', 'Seoul', 'Taipei', 'Beijing', 'Delhi', 'Cairo', 'Rio de Janeiro', 'Quito', 'Medellín', 'Madrid', 'Vienna', 'Budapest', 'Singapore', 'Accra', 'Hanoi', 'Istanbul', 'Cusco', 'Buenos Aires', 'Yogyakarta', 'Sydney', 'Amsterdam']);
  // trips with a date (the rest are someday)
  const planCities = new Set(['Madrid', 'Valencia', 'Toledo', 'Vienna', 'Budapest', 'Medellín', 'Quito', 'Taipei', 'Tokyo', 'Osaka', 'Seoul', 'Busan']);
  for (const [name, lat, lng] of wantCities)
    places.push({ name, lat, lng, want: true, later: !planCities.has(name), rank: firsts.has(name) ? 30 : 110 });
  let shown = new Set();               // labels drawn last frame (kept stable while spinning)

  const visited = new Set(['USA', 'CAN', 'MEX', 'PRI', 'FRA', 'DEU', 'CHE', 'ITA', 'VAT']);
  const wishlist = new Set(['ESP', 'AUT', 'HUN', 'COL', 'ECU', 'TWN', 'JPN', 'KOR']);
  const someday = new Set(['TUR', 'EGY', 'IND', 'CHN', 'VNM', 'SGP', 'ARG', 'GHA', 'BRA', 'PER', 'IDN', 'AUS', 'NLD']);
  const C = { beenState: '#5f9b45', ocean1: '#2a5f8f', ocean2: '#1a4269', land: '#e4e1d9', been: '#b9d79a', want: '#f2b84b', later: '#f6dcaa', border: 'rgba(95,105,100,.5)' };

  const canvas = document.createElement('canvas');
  const tip = document.createElement('span');
  tip.className = 'globe-float';
  el.append(canvas, tip);
  const ctx = canvas.getContext('2d');
  const proj = geoOrthographic().clipAngle(90).precision(0)   // no resampling: the map is already dense, and this keeps frames fast;
  const path = geoPath(proj, ctx);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lite = null, fine = null, max = null, loadMap = null, cur = null, W = 0, H = 0, R = 0, R0 = 0, zoom = 1, rot = [55, -28, 0], spinning = !reduce, visible = false, dirty = true;

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = el.clientWidth; H = el.clientHeight; R0 = Math.min(W, H) / 2 - 18; R = R0 * zoom;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    proj.scale(R).translate([W / 2, H / 2]);
    dirty = true;
  }

  // the home page's teal push-pin photo, turned upright (img/globe-pin.png, 66x128),
  // drawn so its needle tip (32,127) sits exactly on the place
  // Pins: round-head map pins in mixed colors, like a wall map stuck full of pins
  // (gold = places I want to go, so gold isn't used for the others). Every pin's lean and
  // needle length is worked out ONCE, when the globe is sized: lone pins get a short,
  // slightly tilted needle; pins in a crowd fan out on longer needles until no two heads
  // overlap. After that the pins never move on their own: they keep the same angle and
  // length while you spin and zoom, and the needle tip always sits exactly on the place.
  const loadImg = src => { const i = new Image(); i.onload = () => { dirty = true; }; i.src = new URL(src, import.meta.url).href; return i; };
  const COLORS = ['red', 'blue', 'green', 'white', 'black', 'orange', 'pink', 'purple', 'sky'];
  const BALL = Object.fromEntries([...COLORS, 'gold'].map(c => [c, loadImg(`img/pins/ball-${c}.png?v=2`)]));
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  const pinScale = () => Math.max(.75, R0 / 230) * Math.min(1.4, Math.sqrt(zoom) * .8 + .2);
  let layoutFor = 0;                       // R0 the layout was solved for

  function solvePins() {
    const s = Math.max(.75, R0 / 230), r = 4.2 * s, gap = -1.2 * s;   // heads may just touch, like real pins
    // flat local coordinates at zoom 1 (good enough for spacing pins)
    const pts = places.map(p => {
      const h = hash(p.name);
      return { p, h, x: R0 * p.lng * Math.PI / 180 * Math.cos(p.lat * Math.PI / 180), y: -R0 * p.lat * Math.PI / 180,
               color: p.want ? 'gold' : COLORS[h % COLORS.length] };
    });
    for (const o of pts) {
      // crowd around this pin decides how far it fans out, and in which direction
      let cx = 0, cy = 0, n = 0;
      for (const q of pts) if (q !== o) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < 30 * s) { cx += q.x; cy += q.y; n++; } }
      const jitter = (((o.h >>> 8) % 61) - 30) * Math.PI / 180;
      let ang = jitter * .9;                                    // lone pins: lean up to ±27°
      if (n) ang = Math.atan2(o.x - cx / n, -(o.y - cy / n)) + jitter * .5;
      o.L = (12 + ((o.h >>> 16) % 6)) * s * (1 + Math.min(n, 10) * .05);
      o.hx = o.x + Math.sin(ang) * o.L; o.hy = o.y - Math.cos(ang) * o.L;
    }
    for (let it = 0; it < 300; it++) {                          // gently push heads apart
      let moved = 0;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const A = pts[i], B = pts[j];
        let dx = B.hx - A.hx, dy = B.hy - A.hy, d = Math.hypot(dx, dy);
        const min = 2 * r + gap; if (d >= min) continue;
        if (d < .01) { dx = 1; dy = 0; d = 1; }
        const m = (min - d) * .5;
        A.hx -= dx / d * m; A.hy -= dy / d * m; B.hx += dx / d * m; B.hy += dy / d * m; moved++;
      }
      for (const o of pts) {                                    // keep each head on a needle of sane length
        const vx = o.hx - o.x, vy = o.hy - o.y, L = Math.hypot(vx, vy) || 1;
        const Lc = Math.max(10 * s, Math.min(34 * s, L));   // short fans, so crowds stay compact
        o.hx = o.x + vx / L * Lc; o.hy = o.y + vy / L * Lc;
      }
      if (!moved) break;
    }
    for (const o of pts) { o.p.pin = { dx: (o.hx - o.x) / s, dy: (o.hy - o.y) / s, color: o.color }; }
    layoutFor = R0;
  }

  function drawPin(o) {
    const s = pinScale(), [x, y] = o.xy, pin = o.p.pin, r = 4.2 * s;
    // The pin's lean is fixed to the map, not the screen: turn its east/north offset into
    // screen space using the globe's local directions at the tip, so the pin turns and
    // foreshortens with the land under it, plus a little height out of the surface.
    const deg = .5, e = deg * Math.PI / 180, cl = Math.max(.05, Math.cos(o.p.lat * Math.PI / 180));
    const pe = proj([o.p.lng + deg / cl, o.p.lat]), pn = proj([o.p.lng, o.p.lat + deg]);
    const k = 1 / (e * R);                    // screen px per px of offset at this zoom
    const Ex = pe ? (pe[0] - x) * k : 1, Ey = pe ? (pe[1] - y) * k : 0;
    const Nx = pn ? (pn[0] - x) * k : 0, Ny = pn ? (pn[1] - y) * k : -1;
    const up = 5 * s / R;                     // height of the head above the surface
    // The crowd fan only matters when zoomed out. As you zoom in, pins spread apart on
    // their own, so each needle eases back to a short, tidy lean (same direction). This
    // depends only on the zoom level, so pins never wobble.
    const L = Math.hypot(pin.dx, pin.dy) || 1, Lz = Math.max(11, L / Math.pow(zoom, .8));
    const dx = pin.dx / L * Lz, dy = pin.dy / L * Lz;
    const hx = x + s * (Ex * dx - Nx * dy) + (x - W / 2) * up;
    const hy = y + s * (Ey * dx - Ny * dy) + (y - H / 2) * up;
    ctx.globalAlpha = o.fade * (o.p.later ? .6 : 1);   // someday pins are fainter
    // a thicker steel needle: darker edge with a bright core so it reads as metal
    const w = Math.max(1.6, 1.7 * s);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy);
    ctx.strokeStyle = '#7f8987'; ctx.lineWidth = w; ctx.stroke();
    ctx.strokeStyle = 'rgba(240,244,243,.9)'; ctx.lineWidth = w * .4; ctx.stroke();
    const img = BALL[pin.color], d = r * 2.15;
    if (img.complete && img.naturalWidth) ctx.drawImage(img, hx - d / 2, hy - d / 2, d, d);
    ctx.globalAlpha = 1;
    o.hx = hx; o.hy = hy; o.r = r;
  }

  let hits = [], labelHits = [];   // labelHits: where each city name was drawn, so names are clickable too
  // centroid and angular radius of each country, for quick off-screen culling
  // Simplifying split shapes that cross the date line (Russia, Fiji) can flip their winding,
  // which makes them "contain" the whole planet; flip any polygon bigger than a hemisphere back.
  function rewind(f) {
    const g = f.geometry; if (!g) return;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const rings of polys)
      if (geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI) rings.forEach(r => r.reverse());
  }
  function prep(fs) {
    for (const f of fs) {
      rewind(f);
      // the simplified maps can come out with rings wound the wrong way, which on a sphere
      // means "everything except this country" (Russia covered the whole globe); flip those
      const g = f.geometry;
      if (g && /Polygon/.test(g.type)) {
        const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
        for (const poly of polys) {
          const one = { type: 'Polygon', coordinates: poly };
          if (geoArea(one) > 2 * Math.PI) poly.forEach(ring => ring.reverse());
        }
      }
      f.c = geoCentroid(f);
      const [[x0, y0], [x1, y1]] = geoBounds(f);
      f.rad = x1 < x0 ? Math.PI : Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(q => geoDistance(q, f.c)));
    }
    return fs;
  }
  let lastMove = 0;

  // land / been (country) / state (a state I've been to) / want
  // France's overseas regions count as their own places, not as "been to France"
  const overseas = { 'Guyane française': 'French Guiana', 'Martinique': 'Martinique', 'Guadeloupe': 'Guadeloupe', 'Réunion': 'Réunion', 'Mayotte': 'Mayotte' };
  function status(f) {
    const a = f.properties.adm0_a3;
    if (a === 'FRA' && overseas[f.properties.unit]) return 'land';
    return visited.has(a) ? (f.properties.v ? 'state' : 'been') : wishlist.has(a) ? 'want' : someday.has(a) ? 'later' : 'land';
  }

  // zoom, keeping the spot under the cursor (or between two fingers) in place
  // (or, during a two-finger gesture, keep the spot first touched under the fingers'
  // midpoint, so moving both fingers also pans the globe)
  // Wikipedia: tap or click a pin, a visited state or any country for a small card with
  // the article's photo and first lines (fetched live from Wikipedia's summary API), plus
  // a link to the full article. Titles that differ from the label are listed here; an
  // "es:" prefix means the article lives on Spanish Wikipedia.
  const WIKI = {"p": {"East Hampton": "East Hampton, New York", "New York": "New York City", "Albany": "Albany, New York", "Binghamton": "Binghamton, New York", "Rochester": "Rochester, New York", "Syracuse": "Syracuse, New York", "Washington": "Washington, D.C.", "Berlin": "Berlin, New Hampshire", "Lakewood": "Lakewood, Pennsylvania", "Orlando": "Orlando, Florida", "McAllen": "McAllen, Texas", "St-Tite": "Saint-Tite", "San Juan": "San Juan, Puerto Rico", "Puebla": "Puebla (city)", "Veracruz": "Veracruz (city)", "Córdoba": "Córdoba, Veracruz", "Álamo": "Álamo Temapache", "El Naranjo": "El Naranjo, San Luis Potosí", "Cascada de Tamul": "es:Cascada de Tamul", "College Park": "College Park, Maryland", "Allentown": "Allentown, Pennsylvania", "Windsor": "Windsor, New Jersey", "Newark": "Newark, New Jersey", "East Rutherford": "East Rutherford, New Jersey", "New London": "New London, Connecticut", "Montauk": "Montauk, New York", "Amagansett": "Amagansett, New York", "Sag Harbor": "Sag Harbor, New York", "Wainscott": "Wainscott, New York", "Sagaponack": "Sagaponack, New York", "Bridgehampton": "Bridgehampton, New York", "Water Mill": "Water Mill, New York", "Southampton": "Southampton (village), New York", "Hampton Bays": "Hampton Bays, New York", "Riverhead": "Riverhead, New York", "Patchogue": "Patchogue, New York", "Farmingville": "Farmingville, New York", "Bay Shore": "Bay Shore, New York", "Brentwood": "Brentwood, New York", "West Islip": "West Islip, New York", "Flushing": "Flushing, Queens", "Oceanside": "Oceanside, New York", "Haines Falls": "Haines Falls, New York", "Mountain View": "Mountain View, California", "San Mateo": "San Mateo, California", "Tannersville": "Tannersville, Pennsylvania", "San Luis Potosí": "San Luis Potosí (city)", "Valencia": "Valencia", "Toledo": "Toledo, Spain"}, "s": {"Lombardia": "Lombardy", "New York": "New York (state)", "Québec": "Quebec", "District of Columbia": "Washington, D.C.", "Bern": "Canton of Bern", "Distrito Federal": "Mexico City"}, "c": {"Akrotiri Sovereign Base Area": "Akrotiri and Dhekelia", "Aland": "Åland", "Baykonur Cosmodrome": "Baikonur Cosmodrome", "Dhekelia Sovereign Base Area": "Akrotiri and Dhekelia", "Georgia": "Georgia (country)", "Guinea Bissau": "Guinea-Bissau", "Hong Kong S.A.R.": "Hong Kong", "Indian Ocean Territories": "Australian Indian Ocean Territories", "Ireland": "Republic of Ireland", "Macau S.A.R": "Macau", "Macedonia": "North Macedonia", "Republic of Serbia": "Serbia", "S. Sudan": "South Sudan", "Saint Barthelemy": "Saint Barthélemy", "Saint Martin": "Collectivity of Saint Martin", "South Georgia and the Islands": "South Georgia and the South Sandwich Islands", "Spratly Is.": "Spratly Islands", "Swaziland": "Eswatini", "US Naval Base Guantanamo Bay": "Guantanamo Bay Naval Base", "United Republic of Tanzania": "Tanzania", "United States of America": "United States", "Vatican": "Vatican City", "French Guiana": "French Guiana"}};
  const wikiTitle = (kind, name) => WIKI[kind][name] || name;
  const wikiCache = new Map();
  const card = document.createElement('div'); card.className = 'globe-card'; card.hidden = true; el.append(card);
  // on phones the card sits in a strip under the globe instead of on top of it, so the
  // whole globe stays tappable and you can go from one pin to the one next door
  const dock = document.createElement('div'); dock.className = 'globe-dock'; el.after(dock);
  card.addEventListener('pointerdown', e => e.stopPropagation());
  function hideCard() { card.hidden = true; }
  async function showCard(title, name, x, y) {
    const [lang, t] = title.startsWith('es:') ? ['es', title.slice(3)] : ['en', title];
    const pageUrl = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;
    card.innerHTML = '';
    const h = document.createElement('strong'); h.textContent = name;
    const pEl = document.createElement('p'); pEl.textContent = 'Loading…';
    const a = document.createElement('a'); a.href = pageUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Read on Wikipedia →';
    card.append(h, pEl, a);
    const docked = W < 600;
    card.classList.toggle('docked', docked);
    (docked ? dock : el).append(card);
    card.hidden = false;
    if (docked) { card.style.width = card.style.left = card.style.top = ''; }
    else {
      // keep the card inside the globe box, beside the tap
      const cw = Math.min(260, W - 16);
      card.style.width = cw + 'px';
      card.style.left = Math.max(8, Math.min(W - cw - 8, x + 12)) + 'px';
      card.style.top = Math.max(8, Math.min(H - 200, y - 40)) + 'px';
    }
    const key = lang + ':' + t;
    let s = wikiCache.get(key);
    if (!s) {
      try {
        const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`);
        s = r.ok ? await r.json() : null;
      } catch { s = null; }
      wikiCache.set(key, s);
    }
    if (card.hidden || !card.contains(pEl)) return;          // closed or replaced meanwhile
    if (s && s.thumbnail) {
      const img = document.createElement('img'); img.src = s.thumbnail.source; img.alt = ''; img.loading = 'lazy';
      card.insertBefore(img, h);
    }
    const text = s && s.extract ? s.extract : '';
    const max = docked ? 120 : 170;
    pEl.textContent = text.length > max ? text.slice(0, text.lastIndexOf(' ', max - 5)) + '…' : (text || 'Open the article on Wikipedia.');
    if (!docked) card.style.top = Math.max(8, Math.min(H - card.offsetHeight - 8, y - 40)) + 'px';
  }

  function setZoom(z, at, geo) {
    lastMove = performance.now();
    const before = geo || (at && proj.rotate(rot).invert(at));
    const inside = at && (at[0] - W / 2) ** 2 + (at[1] - H / 2) ** 2 < R * R;
    zoom = Math.max(1, Math.min(40, z)); R = R0 * zoom; proj.scale(R); dirty = true;
    if (before && (geo || inside)) {
      for (let i = 0; i < 4; i++) {             // nudge the rotation until that spot is back under the cursor
        const now = proj.rotate(rot).invert(at); if (!now) break;
        rot = [rot[0] + (now[0] - before[0]), Math.max(-85, Math.min(85, rot[1] + (now[1] - before[1]))), 0];
      }
      proj.rotate(rot);
    }
    zin.disabled = zoom >= 40;
    // the most detailed map only downloads once someone zooms in close
    if (zoom >= 4 && !max && loadMap && !el.dataset.max) { el.dataset.max = 1; loadMap('globe-max.json').then(m => { max = m; dirty = true; }); } zout.disabled = zoom <= 1;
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
    // One map, built from Natural Earth's 10m states/provinces so country fills, visited
    // states, coastlines, country borders and state lines all share the exact same edges
    // (no slivers between them). Two levels of detail, picked by zoom only (never by
    // movement), so nothing pops while dragging.
    const m = cur = zoom >= 6 && max ? max : zoom >= 2 && fine ? fine : lite;
    const ctr = [-rot[0], -rot[1]], view = Math.asin(Math.min(1, Math.hypot(W, H) / 2 / R)) + .05;
    const onScreen = list => zoom > 1.05 ? list.filter(f => geoDistance(f.c, ctr) < view + f.rad) : list;
    proj.clipExtent(zoom > 1.05 ? [[-20, -20], [W + 20, H + 20]] : null);
    const shapes = { land: new Path2D(), been: new Path2D(), state: new Path2D(), want: new Path2D(), later: new Path2D() };
    for (const f of onScreen(m.areas)) path.context(shapes[status(f)])(f);
    const lines = new Path2D(); path.context(lines); for (const f of onScreen(m.lines)) path(f);
    path.context(ctx);
    ctx.fillStyle = C.land; ctx.fill(shapes.land);
    ctx.fillStyle = C.been; ctx.fill(shapes.been);
    ctx.fillStyle = C.beenState; ctx.fill(shapes.state);
    ctx.fillStyle = C.want; ctx.fill(shapes.want);
    ctx.fillStyle = C.later; ctx.fill(shapes.later);
    ctx.strokeStyle = C.border; ctx.lineWidth = .6; ctx.stroke(lines);
    // state and province lines fade in as you zoom, so the zoomed-out globe stays clean
    const sa = Math.max(0, Math.min(1, (zoom - 1.15) / .6));
    if (sa > 0) {
      const sl = new Path2D(); path.context(sl); for (const f of onScreen(m.states)) path(f); path.context(ctx);
      ctx.strokeStyle = `rgba(80,95,90,${(.32 * sa).toFixed(3)})`; ctx.lineWidth = zoom > 2 ? .6 : .4; ctx.stroke(sl);
    }
    proj.clipExtent(null);
    // shading so the sphere reads as round
    const sg = ctx.createRadialGradient(W / 2 - R * .3, H / 2 - R * .35, R * .2, W / 2, H / 2, R * 1.02);
    sg.addColorStop(0, 'rgba(255,255,255,.18)'); sg.addColorStop(.7, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(20,50,45,.22)');
    ctx.fillStyle = sg; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    // pins, back to front
    const center = [-rot[0], -rot[1]];
    const vis = places.map(p => ({ p, d: geoDistance([p.lng, p.lat], center) }))
      .filter(o => o.d < Math.PI / 2 - .02)
      .map(o => ({ ...o, xy: proj([o.p.lng, o.p.lat]), fade: Math.min(1, (Math.PI / 2 - o.d) / .25) }));
    if (layoutFor !== R0) solvePins();
    vis.sort((a, b) => a.xy[1] - b.xy[1]).forEach(drawPin);
    const ks = pinScale();
    hits = vis.map(o => ({ p: o.p, fade: o.fade, d: o.d, head: [o.hx, o.hy, o.r, o.xy[0], o.xy[1], ks / 8] }));
    drawLabels();
  }

  // Always-on labels with collision avoidance: place names by priority (labels
  // already showing first, so they don't flicker), try right / left / above / below
  // the pin head, and skip a name if every spot would overlap another label or pin.
  // Zooming in spreads pins apart, so more names appear.
  // Names: every visible pin gets its name if there is any room. First choice is right
  // beside the pin; if that's taken, the name moves a little way out (up to ~55 px) and a
  // thin leader line ties it back to its pin, so nothing floats loose. Names never overlap
  // each other or other pins' heads; only when there is truly no room is a name skipped.
  // City names: which names show, and on which side of their pin, is worked out ONCE per
  // zoom step on a flat map (like the pin layout), never from the current view. So a name
  // that shows at the start keeps showing as the globe turns (it only fades at the edge of
  // the globe), and a name that's hidden stays hidden until you zoom in a step.
  let labelCache = null;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { labelCache = null; dirty = true; });
  const labelFont = () => {
    const fs = Math.round(Math.max(11, Math.min(13, R0 / 26)));
    return [fs, `500 ${fs}px Barlow, system-ui, sans-serif`];
  };
  function labelLayout() {
    const zb = Math.pow(1.5, Math.round(Math.log(zoom) / Math.log(1.5)));   // zoom step
    const key = R0 + '|' + zb;
    if (labelCache && labelCache.key === key) return labelCache.map;
    const [fs, font] = labelFont(); ctx.font = font;
    const s = Math.max(.75, R0 / 230) * Math.min(1.4, Math.sqrt(zb) * .8 + .2), r = 4.2 * s;
    const th = fs + 2, g = r + 3, u = fs / 12, K = R0 * zb * Math.PI / 180;
    const pts = places.filter(p => p.pin).map(p => {
      const x = K * p.lng * Math.cos(p.lat * Math.PI / 180), y = -K * p.lat;
      const L = Math.hypot(p.pin.dx, p.pin.dy) || 1, Lz = Math.max(11, L / Math.pow(zb, .8));
      const hx = x + s * p.pin.dx / L * Lz, hy = y + s * p.pin.dy / L * Lz;
      return { p, hx, hy, w: ctx.measureText(p.name).width, own: [hx - r - 1, hy - r - 1, hx + r + 1, hy + r + 1] };
    });
    const pins = pts.map(o => o.own), labels = [], map = new Map();
    const over = (b, list, skip) => list.some(o => o !== skip && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const place = (o, lx, ly, lead, overPins) => {
      const b = [lx - 2, ly - 1, lx + o.w + 2, ly + th + 1];
      if (over(b, labels) || (!overPins && over(b, pins, o.own))) return false;
      labels.push(b);
      map.set(o.p.name, { ox: lx - o.hx, oy: ly - o.hy, w: o.w, lead: lead && [lead[0] - o.hx, lead[1] - o.hy] });
      return true;
    };
    const order = pts.slice().sort((a, b) => a.p.rank - b.p.rank), left = [];
    for (const o of order) {                       // pass 1: right beside the pin (nudged up or down if needed)
      const { hx, hy, w } = o, spots = [];
      for (const dy of [0, -.6, .6, -1.1, 1.1]) spots.push([hx + g, hy - th / 2 + dy * th], [hx - g - w, hy - th / 2 + dy * th]);
      spots.push([hx - w / 2, hy - r - 2 - th], [hx - w / 2, hy + r + 2]);
      let ok = spots.some(([lx, ly]) => place(o, lx, ly));
      // the key cities (home, NYC, capitals...) always get a name, even over a crowd of pins
      if (!ok && o.p.rank < 18) ok = spots.some(([lx, ly]) => place(o, lx, ly, null, true));
      if (!ok) left.push(o);
    }
    for (const o of zb >= 3 ? left : []) {        // pass 2 (zoomed in): a short way out, with a leader line
      let ok = false;
      for (const d of [20 * u, 32 * u, 46 * u]) {
        for (let k = 0; k < 8 && !ok; k++) {
          const ang = k * Math.PI / 4, cx = o.hx + Math.cos(ang) * d, cy = o.hy + Math.sin(ang) * d;
          const c = Math.cos(ang), lx = c > .3 ? cx : c < -.3 ? cx - o.w : cx - o.w / 2;
          ok = place(o, lx, cy - th / 2, [cx, cy]);
        }
        if (ok) break;
      }
    }
    labelCache = { key, map };
    return map;
  }

  function drawLabels() {
    const lay = labelLayout(), [fs, font] = labelFont(), th = fs + 2;
    ctx.font = font; ctx.textBaseline = 'middle';
    labelHits = [];
    const next = new Set(), placed = [];
    for (const h of hits) {
      // names fade out over the last ~30° before the edge, where the globe squeezes them together
      const a = Math.min(1, Math.max(0, (Math.PI / 2 - .08 - h.d) / .45));
      const L = lay.get(h.p.name); if (!L || a <= .02) continue;
      const [hx, hy] = h.head, lx = hx + L.ox, ly = hy + L.oy;
      const b = [lx - 2, ly - 1, lx + L.w + 2, ly + th + 1];
      if (b[2] < 0 || b[0] > W || b[3] < 0 || b[1] > H) continue;
      placed.push({ h, a, lx, ly, b, lead: L.lead && [hx + L.lead[0], hy + L.lead[1]] });
      next.add(h.p.name);
    }
    // leader lines first, under the names
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.85)';
    for (const { h, a, lead } of placed) if (lead) {
      const [hx, hy, r] = h.head, ang = Math.atan2(lead[1] - hy, lead[0] - hx);
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * (r + 1), hy + Math.sin(ang) * (r + 1)); ctx.lineTo(lead[0], lead[1]); ctx.stroke();
    }
    ctx.lineJoin = 'round';
    for (const { h, a, lx, ly, b } of placed) {
      ctx.globalAlpha = a;
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.92)';
      ctx.strokeText(h.p.name, lx, ly + th / 2);
      ctx.fillStyle = h.p.want ? '#7a5200' : '#2f3b37'; ctx.fillText(h.p.name, lx, ly + th / 2);
      if (a > .5) labelHits.push({ b, h });
    }
    ctx.globalAlpha = 1;
    shown = next;
  }

  let last = 0;
  function frame(t) {
    if (visible) {
      if (spinning && !dragging) { rot[0] += (last ? Math.min(t - last, 50) : 16) * 0.006; dirty = true; }
      if (dirty && lite) { draw(); dirty = false; }
    }
    last = t;
    requestAnimationFrame(frame);
  }

  // zoom: wheel / trackpad pinch, two-finger pinch, and +/- buttons
  const zbox = document.createElement('div'); zbox.className = 'globe-zoom';
  const zin = document.createElement('button'), zout = document.createElement('button');
  zin.type = zout.type = 'button';
  // drawn as SVG, not text, so the + and − sit exactly in the middle of the circle on every font
  const icon = d => `<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`;
  zin.innerHTML = icon('M2 7h10M7 2v10'); zout.innerHTML = icon('M2 7h10');
  zin.setAttribute('aria-label', 'Zoom in'); zout.setAttribute('aria-label', 'Zoom out');
  zin.onclick = () => { spinning = false; setZoom(zoom * 1.5); };
  zout.onclick = () => setZoom(zoom / 1.5);
  zbox.append(zin, zout); el.append(zbox);
  // Scroll-to-zoom only works after you click the globe, so scrolling the page past it
  // never gets stuck. Clicking anywhere else (or leaving it) turns it off again.
  let armed = false;
  const hint = document.createElement('div'); hint.className = 'globe-hint-pop';
  hint.textContent = 'Click the globe to zoom'; el.append(hint);
  let hintT = 0;
  const showHint = () => { hint.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('on'), 1400); };
  canvas.addEventListener('pointerdown', () => { armed = true; el.classList.add('armed'); hint.classList.remove('on'); });
  document.addEventListener('pointerdown', e => { if (!el.contains(e.target)) { armed = false; el.classList.remove('armed'); } });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { armed = false; el.classList.remove('armed'); } });
  canvas.addEventListener('wheel', e => {
    if (!armed && !e.ctrlKey) { showHint(); return; }   // let the page scroll
    e.preventDefault(); spinning = false; tip.style.opacity = 0;
    const bx = canvas.getBoundingClientRect();
    setZoom(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025)), [e.clientX - bx.left, e.clientY - bx.top]);
  }, { passive: false });
  const touches = new Map(); let pinch0 = 0, zoom0 = 1, pinchGeo = null;
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      pinch0 = spread(); zoom0 = zoom; dragging = false;
      const [a, b] = [...touches.values()], bx = canvas.getBoundingClientRect();
      pinchGeo = proj.rotate(rot).invert([(a.x + b.x) / 2 - bx.left, (a.y + b.y) / 2 - bx.top]);
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && pinch0) {
      spinning = false; moved = true;
      const [a, b] = [...touches.values()], bx = canvas.getBoundingClientRect();
      setZoom(zoom0 * spread() / pinch0, [(a.x + b.x) / 2 - bx.left, (a.y + b.y) / 2 - bx.top], pinchGeo);
    }
  });
  // keep two-finger gestures for the globe: otherwise the phone zooms the page or
  // scrolls and cancels the pinch halfway
  canvas.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) el.addEventListener(ev, e => e.preventDefault());
  const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);

  // drag to spin
  let dragging = false, moved = false, sx = 0, sy = 0, r0 = rot.slice();
  canvas.addEventListener('pointerdown', e => { if (touches.size > 1) return; dragging = true; hideCard(); moved = false; sx = e.clientX; sy = e.clientY; r0 = rot.slice(); try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => {
    if (dragging && touches.size < 2) {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; spinning = false; tip.style.opacity = 0; }
      const k = 75 / R;  // spins slower when zoomed in
      rot = [r0[0] + dx * k, Math.max(-85, Math.min(85, r0[1] - dy * k)), 0];
      lastMove = performance.now();
      dirty = true;
    } else if (e.pointerType === 'mouse') label(e);
  });
  // double tap (or double click): zoom in one step toward that spot
  let lastTap = { t: 0, x: 0, y: 0 };
  canvas.addEventListener('pointerup', e => {
    dragging = false;
    if (moved) return;
    const bx = canvas.getBoundingClientRect(), tx = e.clientX - bx.left, ty = e.clientY - bx.top, now = performance.now();
    if (now - lastTap.t < 320 && Math.hypot(tx - lastTap.x, ty - lastTap.y) < 30) {
      lastTap = { t: 0, x: 0, y: 0 }; spinning = false; tip.style.opacity = 0;
      setZoom(zoom * 1.5, [tx, ty]);
      return;
    }
    lastTap = { t: now, x: tx, y: ty };
    const w = label(e, true);
    if (w) {
      tip.style.opacity = 0; spinning = false;
      const b = canvas.getBoundingClientRect();
      showCard(w[0], w[1], e.clientX - b.left, e.clientY - b.top);
    } else hideCard();
  });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.style.opacity = 0; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  function label(e, tap) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let text = '', ax = x, ay = y, side = false, want = false, wiki = null;
    // a city name counts as its pin
    const pad = tap ? 6 : 2;
    for (const { b: lb, h: lh } of labelHits) {
      if (x >= lb[0] - pad && x <= lb[2] + pad && y >= lb[1] - pad && y <= lb[3] + pad) {
        const [hx, hy, r] = lh.head;
        text = ' '; ax = hx + r + 3; ay = hy; side = true; want = !!lh.p.want; wiki = [wikiTitle('p', lh.p.name), lh.p.name];
        break;
      }
    }
    for (let i = hits.length - 1; i >= 0 && !text; i--) {
      const [hx, hy, r, tx, ty, k] = hits[i].head;
      // the head, or anywhere along the needle down to the tip
      const onHead = (x - hx) ** 2 + (y - hy) ** 2 <= (r + (tap ? 12 : 3)) ** 2;
      const t = Math.max(0, Math.min(1, ((x - hx) * (tx - hx) + (y - hy) * (ty - hy)) / ((tx - hx) ** 2 + (ty - hy) ** 2)));
      const onNeedle = Math.hypot(x - (hx + t * (tx - hx)), y - (hy + t * (ty - hy))) <= (tap ? 12 : 6) * Math.max(k * 8, 1);
      if (onHead || onNeedle) { text = shown.has(hits[i].p.name) ? ' ' : hits[i].p.name; ax = hx + r + 3; ay = hy; side = true; want = !!hits[i].p.want; wiki = [wikiTitle('p', hits[i].p.name), hits[i].p.name]; break; }
    }
    if (!text && (x - W / 2) ** 2 + (y - H / 2) ** 2 < R * R) {  // inside the sphere
      const ll = proj.invert([x, y]);
      const f = ll && (cur || lite).areas.find(f => geoContains(f, ll));
      if (f) {
        const { unit } = f.properties, s = status(f);
        const admin = f.properties.adm0_a3 === 'FRA' && overseas[unit] || f.properties.admin;
        text = s === 'state' ? (unit === admin ? admin : `${unit}, ${admin}`) + ' · been'
          : admin + (s === 'been' ? ' · been' : s === 'want' ? ' · planning to go' : s === 'later' ? ' · someday' : '');
        wiki = s === 'state' && unit !== admin ? [wikiTitle('s', unit), unit] : [wikiTitle('c', admin), admin];
      }
    }
    const pinHit = text === ' ';
    if (pinHit) text = '';
    tip.textContent = text;
    tip.style.opacity = text ? 1 : 0;
    tip.classList.toggle('side', side);
    tip.classList.toggle('want', want);
    tip.style.left = ax + 'px'; tip.style.top = (side ? ay : ay - 10) + 'px';
    canvas.style.cursor = text || pinHit ? 'pointer' : 'grab';
    if (tap && text && spinning) spinning = false;
    return wiki;
  }

  // only load the map and animate while the globe is on screen
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !lite && !el.dataset.loading) {
      el.dataset.loading = 1;
      const load = file => fetch(new URL(file, import.meta.url)).then(r => r.json()).then(t => {
        const L = k => t.objects[k] ? prep(feature(t, t.objects[k]).features) : [];
        return { areas: L('areas'), lines: [...L('borders'), ...L('coast')], states: L('states') };
      });
      loadMap = load;
      load('globe-lite.json').then(m => { lite = m; dirty = true; return load('globe-detail.json'); })
        .then(m => { fine = m; dirty = true; });
    }
  }, { rootMargin: '400px' }).observe(el);

  new ResizeObserver(size).observe(el);
  size();
  requestAnimationFrame(frame);
}
