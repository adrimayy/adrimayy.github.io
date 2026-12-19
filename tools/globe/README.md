Source for /globe.js (the Fun facts globe). Edit globe-src.js, then rebuild:

    npm i d3-geo@3 topojson-client@3 esbuild
    npx esbuild globe-src.js --bundle --minify --format=esm --outfile=../../globe.js

/countries.json is world-atlas countries-110m (loads first); /countries-detail.json is countries-50m (swapped in after). Both have the `land` object removed.
