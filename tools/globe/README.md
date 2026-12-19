Source for /globe.js (the Fun facts globe). Edit globe-src.js, then rebuild:

    npm i d3-geo@3 topojson-client@3 esbuild
    npx esbuild globe-src.js --bundle --minify --format=esm --outfile=../../globe.js

Map data: /globe-lite.json (zoomed out) and /globe-detail.json (2x zoom and in) are built
with build-map.sh from Natural Earth's ne_10m_admin_1_states_provinces.geojson and a
tools/globe/places.geojson of the visited pins, copied next to the script (npm i mapshaper):

    bash build-map.sh 1% globe-lite.json
    bash build-map.sh 3% globe-detail.json
    bash build-map.sh 12% globe-max.json   # loaded only once you zoom past 4x

Everything comes from one shared topology, so country fills, visited states (v=1, any
state containing a pin), coastlines, country borders and state lines line up exactly.
France and Italy are grouped by region; countries outside the list in build-map.sh are
dissolved to one shape each. Rebuild when places or the country lists change.
