#!/bin/bash
# bundles the 3D viewer into one file. Needs: npm i three esbuild (NM = folder that has node_modules)
NM=${NM:-/tmp/work/mon/web}; D=$(cd "$(dirname "$0")" && pwd); O=$D/../../../demo/monroe-truck-equipment/show; mkdir -p $O
NODE_PATH=$NM/node_modules $NM/node_modules/.bin/esbuild $D/entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=none --banner:js="/* Monroe showroom 3D viewer. Source: tools/monroe/showroom. Includes three.js (MIT, threejs.org/license) and meshoptimizer (MIT). */" --outfile=$O/viewer3d.js
