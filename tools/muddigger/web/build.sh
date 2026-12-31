#!/bin/bash
# bundles the 3D into one file for the page. Needs three and esbuild (NM = folder that has node_modules)
NM=${NM:-/tmp/work/md/web}; D=$(cd "$(dirname "$0")" && pwd); O=$D/../../../demo/mud-digger-offroad/s; mkdir -p $O
NODE_PATH=$NM/node_modules $NM/node_modules/.bin/esbuild $D/entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=none --banner:js="/* Mud Digger demo 3D. Source: tools/muddigger/web. Includes three.js (MIT, threejs.org/license) and meshoptimizer (MIT). */" --outfile=$O/rig3d.js
