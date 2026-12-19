Source for /globe.js (the Fun facts globe). Edit globe-src.js, then rebuild:

    npm i d3-geo@3 topojson-client@3 esbuild
    npx esbuild globe-src.js --bundle --minify --format=esm --outfile=../../globe.js

/countries.json is world-atlas countries-50m simplified to 12% (zoomed out); /countries-detail.json is countries-50m at 30% (from 2x zoom). Both made with mapshaper, `land` removed.
/states.json: Natural Earth 10m admin-1 lines for the visited and want-to-visit countries, simplified with mapshaper (2.5%).
/visited-states.json: Natural Earth 10m admin-1 states containing a visited place (France and Italy dissolved to regions), simplified 8%. Rebuild it if places change.
