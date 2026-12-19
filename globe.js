// Fun facts: a spinning globe with a teal pin for every place I've been.
// Drag to spin; hover (or tap) a pin to see its name.
(function () {
  const el = document.getElementById('globe');
  if (!el || !window.Globe) return;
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

  const css = getComputedStyle(document.documentElement);
  const teal = (css.getPropertyValue('--accent') || '#0f7a6c').trim();

  const globe = Globe({ animateIn: false })(el)
    .backgroundColor('rgba(0,0,0,0)')
    .showAtmosphere(true).atmosphereColor('#9fd3c7').atmosphereAltitude(0.12)
    .pointsData(places).pointLat('lat').pointLng('lng')
    .pointColor(() => teal).pointAltitude(0.025).pointRadius(0.42).pointsMerge(false)
    .pointLabel(d => `<span class="globe-tip">${d.name}</span>`)
    .width(el.clientWidth).height(el.clientHeight);

  // ocean and land in the site's quiet palette
  globe.globeMaterial().color.set('#dceee9');
  fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then(r => r.json()).then(world => {
    const land = topojson.feature(world, world.objects.countries).features;
    globe.polygonsData(land)
      .polygonCapColor(() => '#fbfaf7').polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => '#c9d6d1').polygonAltitude(0.004);
  });

  globe.pointOfView({ lat: 32, lng: -55, altitude: 2.1 });
  const c = globe.controls();
  c.enableZoom = false;            // don't hijack page scrolling
  c.autoRotate = true; c.autoRotateSpeed = 0.45;
  el.addEventListener('pointerdown', () => { c.autoRotate = false; });

  new ResizeObserver(() => globe.width(el.clientWidth).height(el.clientHeight)).observe(el);
})();
