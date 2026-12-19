// Fun facts: a spinning globe with a 3D teal pin on every place I've been.
// Drag to spin, hover a pin or a country for its name.
// Visited countries are teal, the ones I want to visit are gold.
import Globe from 'https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/+esm';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.185.1/+esm';
import { feature } from 'https://cdn.jsdelivr.net/npm/topojson-client@3/+esm';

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


  const teal = '#2e7d72';
  // countries I've been to (world-atlas ids): US, Canada, Mexico, Puerto Rico, France, Germany, Switzerland, Italy, Vatican
  const visited = new Set(['840', '124', '484', '630', '250', '276', '756', '380', '336']);
  // countries I want to visit: China, India, Brazil, South Korea, Taiwan, Egypt, Japan
  const wishlist = new Set(['156', '356', '076', '410', '158', '818', '392']);

  // one 3D map pin: a glossy ball on a tapered needle, tip at the origin, pointing along +Y
  const pinMat = new THREE.MeshPhongMaterial({ color: teal, shininess: 70, specular: 0x557770 });
  const dotMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 30 });
  const needle = new THREE.ConeGeometry(0.42, 2.6, 16); needle.rotateX(Math.PI); needle.translate(0, 1.3, 0);
  const head = new THREE.SphereGeometry(0.95, 24, 16); head.translate(0, 3.1, 0);
  const dot = new THREE.SphereGeometry(0.42, 16, 12); dot.translate(0, 3.1, 0.68);
  const makePin = () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(needle, pinMat), new THREE.Mesh(head, pinMat), new THREE.Mesh(dot, dotMat));
    return g;
  };
  const up = new THREE.Vector3(0, 1, 0);

  const globe = new Globe(el, { animateIn: false })
    .backgroundColor('rgba(0,0,0,0)')
    .showAtmosphere(true).atmosphereColor('#9fd3c7').atmosphereAltitude(0.12)
    .customLayerData(places)
    .customThreeObject(makePin)
    .customThreeObjectUpdate((obj, d) => {
      const c = globe.getCoords(d.lat, d.lng, 0.006);
      obj.position.set(c.x, c.y, c.z);
      obj.scale.setScalar(1.9);
      const out = new THREE.Vector3(c.x, c.y, c.z).normalize();
      obj.quaternion.setFromUnitVectors(up, out);
      // turn the white dot toward the camera side of the pin
      obj.rotateY(Math.atan2(out.x, out.z));
    })
    .customLayerLabel(d => `<span class="globe-tip">${d.name}</span>`)
    .width(el.clientWidth).height(el.clientHeight);

  // soft light so the pins read as 3D
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(1, 1, 1);
  globe.lights([new THREE.AmbientLight(0xffffff, 2.2), sun]);

  // ocean and land in the site's quiet palette; visited countries teal, wishlist gold
  globe.globeMaterial().color.set('#dceee9');
  fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json').then(r => r.json()).then(world => {
    const land = feature(world, world.objects.countries).features;
    globe.polygonsData(land)
      .polygonCapCurvatureResolution(2)
      .polygonCapColor(f => visited.has(String(f.id)) ? '#8fcfc1' : wishlist.has(String(f.id)) ? '#f1cd86' : '#fbfaf7')
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => 'rgba(150,170,165,.6)').polygonAltitude(0.003)
      .polygonLabel(f => {
        const id = String(f.id), note = visited.has(id) ? ' · been' : wishlist.has(id) ? ' · want to go' : '';
        return `<span class="globe-tip">${f.properties.name}${note}</span>`;
      });
  });

  globe.pointOfView({ lat: 32, lng: -55, altitude: 2.1 });
  const c = globe.controls();
  c.enableZoom = false;            // don't hijack page scrolling
  c.autoRotate = true; c.autoRotateSpeed = 0.45;
  el.addEventListener('pointerdown', () => { c.autoRotate = false; });

  new ResizeObserver(() => globe.width(el.clientWidth).height(el.clientHeight)).observe(el);
}
