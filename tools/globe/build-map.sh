set -e
PCT=$1; OUT=$2
STATEC='["USA","CAN","MEX","FRA","DEU","CHE","ITA","CHN","IND","BRA","KOR","TWN","EGY","JPN","ECU","COL","ESP","GHA","VNM","TUR","PER","ARG","IDN","AUS","HUN","AUT","NLD"]'
npx mapshaper adm1.geojson \
 -each "unit = !$STATEC.includes(adm0_a3) ? admin : (adm0_a3=='FRA'||adm0_a3=='ITA') ? region : name" \
 -filter-fields unit,adm0_a3,admin \
 -dissolve unit,adm0_a3 copy-fields=admin \
 -join places.geojson calc='n=count()' \
 -each "v = n>0 ? 1 : 0" -filter-fields unit,adm0_a3,admin,v \
 -simplify $PCT keep-shapes \
 -rename-layers areas \
 -innerlines where="A.adm0_a3 != B.adm0_a3" + name=borders \
 -target areas -innerlines where="A.adm0_a3 == B.adm0_a3" + name=states \
 -target areas -lines + name=coast \
 -filter target=coast 'TYPE=="outer"' \
 -o target=areas,borders,states,coast format=topojson quantization=30000 $OUT 2>&1 | tail -1
