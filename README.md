# Oxford campus | interactive exterior study

Open index.html in a browser with WebGL 2. The viewer works offline. Drag to orbit, right-drag to pan and scroll to zoom. Use two fingers to pan or pinch on touchscreens.

The Lyceum uses a hand-built exterior based on the mapped footprint and [historical photographs](https://commons.wikimedia.org/wiki/File:Olemisslyceum.jpg). See the [UM buildings guide](https://catalog.olemiss.edu/2008/fall/university/buildings.pdf). The reference photograph is not bundled. Dimensions, materials, planting, furniture and grades around foundations are estimates. This is a visualization, not a surveyed model. No interiors.

## Sources

- campus.js contains the adapted geographic database © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Local metres east and south of 34.3655, -89.536. Rows contain feature type, coordinates, name, subtype and level count or zero.
- heights.js is a 512 by 512 [USGS 3DEP elevation service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) export, WGS84 bounds -89.55122,34.35153,-89.52078,34.37677. Centimetres relative to 155 m, north first. Output spacing about 5.5 m, not a statement of source accuracy. Grades are blended around featured buildings.
- materials.js packages JPEG maps and a Radiance HDR environment from [Poly Haven](https://polyhaven.com/license) under CC0. [Red Brick 03](https://polyhaven.com/a/red_brick_03), [Grass Ground](https://polyhaven.com/a/grass_ground), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Brushed Concrete](https://polyhaven.com/a/brushed_concrete), [Spruit Sunrise](https://polyhaven.com/a/spruit_sunrise).
- Three.js MIT license in THREE-LICENSE.txt.

## Build

Edit main.js and rebuild viewer.js using Node.js.

    npm install --no-save three@0.170.0 esbuild@0.28.2
    npx esbuild main.js --bundle --minify --outfile=viewer.js

The Student Union uses the [architects' project photographs](https://eleyguildhardy.com/work/ole-miss-student-union/) as a visual reference. Its terrace placement and dimensions are approximate. The stadium, library, Pavilion, Walk of Champions and Ventress Hall have illustrative details. Most other buildings are generated from footprints and estimated heights. Tree locations and branching are procedural. Far trees use crossed foliage cards and nearby trees add branches and more foliage. Some intersections, slopes and foundations may clip when seen close up.

The offline material pack is loaded with the page and its JPEG textures are decoded asynchronously. This does not stream geographic tiles or use GPU-native KTX2 compression. Drag performance depends on resolution, device and view.

## Landscape rendering

The opening view looks down the approach to the Lyceum. A procedural cloud sky is paired with the HDR environment for indirect light and reflections. Instanced foliage clusters and tapered grass blades respond to the same travelling wind field. Branching trees, contact shading and fallen leaves are concentrated near the Lyceum and the Walk of Champions. Tree placement is illustrative.

Set the operating system's Reduce Motion preference to freeze vegetation and skip camera flights. The viewer renders on demand when zoomed far out and pauses wind animation when hidden.
