# University of Mississippi · Oxford campus

Open index.html directly in a WebGL 2 browser. The viewer runs offline. Choose a view, drag to orbit, right-drag to pan, or scroll to zoom. Touchscreens support pinch and two-finger pan.

The model covers the main campus and nearby blocks. It approximates exterior geometry on flat terrain. Building outlines, roads, paths, and some floor counts come from OpenStreetMap. Other heights, trees, architectural details, and athletic facilities are illustrative. The Lyceum and Vaught-Hemingway Stadium have custom geometry. No interiors are included.

Map data in campus.js © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates are local metres east and south of 34.3655, -89.536. Each entry contains feature type, coordinates, name, subtype, and mapped level count or zero. The file includes the adapted geographic database.

To rebuild viewer.js after editing main.js, run these commands in this directory with Node.js installed.

    npm install --no-save three@0.170.0 esbuild@0.28.2
    npx esbuild main.js --bundle --minify --outfile=viewer.js

Three.js is bundled under the MIT license. See THREE-LICENSE.txt.
