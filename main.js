import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(47, 1, 0.45, 6500)
const renderer = new T.WebGLRenderer({ antialias: true })
document.body.prepend(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
const controls = new OrbitControls(camera, renderer.domElement)
controls.screenSpacePanning = false
controls.maxPolarAngle = 1.84
controls.maxDistance = 2000
controls.minDistance = 6
scene.background = new T.Color(0xb6d4e6)
scene.fog = new T.FogExp2(0xd3e1e5, 0.00036)
const sun = new T.DirectionalLight(0xffe2be, 2.82)
scene.add(new T.HemisphereLight(0xfffaff, 0xbec8dd, 1.02), sun, sun.target)
sun.castShadow = true
sun.shadow.mapSize.setScalar(
  Math.min(4096, renderer.capabilities.maxTextureSize),
)
sun.shadow.normalBias = 0.024
sun.shadow.bias = -0.000009
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.84
const pending = []
function load(id, color = false) {
  const t = new T.TextureLoader().load(images[id], () => request())
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  if (color) t.colorSpace = T.SRGBColorSpace

  return t
}
function surface(key, tint, strength = 0.65) {
  const mat = new T.MeshStandardMaterial({ color: tint, roughness: 1 })
  for (const [channel, suffix] of Object.entries({
    map: 'diff',
    normalMap: 'nor_gl',
    roughnessMap: 'rough',
    aoMap: 'ao',
  })) {
    const url = images[key + '_' + suffix]
    pending.push(
      new Promise((resolve, reject) => {
        new T.TextureLoader().load(
          url,
          (t) => {
            t.wrapS = t.wrapT = T.RepeatWrapping
            t.anisotropy = 8
            if (channel == 'map') t.colorSpace = T.SRGBColorSpace
            mat[channel] = t
            mat.needsUpdate = true
            resolve()
            request()
          },
          undefined,
          reject,
        )
      }),
    )
  }
  mat.normalScale.setScalar(strength)
  mat.aoMapIntensity = 0.65
  return mat
}
const brick = surface('red_brick_03', 0xcb9888),
  cement = surface('brushed_concrete', 0xe5d7c4),
  paving = surface('asphalt_02', 0xbdbcc0)
const meadow = surface('grass_ground', 0xb1ec8f)
pending.push(
  new Promise((resolve, reject) =>
    new RGBELoader().load(
      images['sky.hdr'],
      (t) => {
        t.mapping = T.EquirectangularReflectionMapping
        scene.environment = t
        scene.environmentRotation.y = 1.9
        scene.background = new T.Color(0x95bcd4)
        scene.environmentIntensity = 0.46
        scene.backgroundIntensity = 0.95
        request()
        resolve()
      },
      undefined,
      reject,
    ),
  ),
)
// A continuous, world-aligned sky keeps the HDR panorama's distant ground out of view.
const sky = new T.Mesh(
  new T.SphereGeometry(4000, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;
 void main(){dir=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: `varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 v=normalize(dir);float h=max(0.,v.y);
 vec3 color=mix(vec3(1.12,1.01,.85),vec3(.115,.365,.73),smoothstep(0.,.77,pow(h,.66)));
 vec2 p=v.xz*2.8/(h+.13);float clouds=0.,amp=.5;
 for(int i=0;i<6;i++){clouds+=amp*noise(p);p=mat2(1.65,1.23,-1.23,1.65)*p; amp*=.52;}
 color=mix(color,vec3(1.68,1.54,1.3),smoothstep(.49,.78,clouds)*smoothstep(.01,.18,h)*.86);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = 1000
scene.add(sky)

const glass = new T.MeshStandardMaterial({
  color: 0x34475a,
  metalness: 0.32,
  roughness: 0.245,
  envMapIntensity: 1.15,
})
function consolidate(parent) {
  const sets = new Map()
  for (const o of [...parent.children]) {
    if (!o.isMesh) continue
    o.updateMatrix()
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrix)
    if (!sets.has(o.material)) sets.set(o.material, [])
    sets.get(o.material).push(g)
    parent.remove(o)
  }
  for (const [m, gs] of sets) mesh(parent, mergeGeometries(gs), m)
}

let seed = 417
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const tau = Math.PI * 2,
  cream = 0xfff6e2,
  navy = 0x142d4e
function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function texture(c) {
  const t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
const paint = new Map()
function material(m) {
  if (m.isMaterial) return m
  if (!paint.has(m))
    paint.set(m, new T.MeshStandardMaterial({ color: m, roughness: 0.87 }))
  return paint.get(m)
}
function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, material(m))
  o.position.set(x, y, z)
  parent.add(o)
  o.castShadow = o.receiveShadow = true
  return o
}
const cube = new T.BoxGeometry()
function box(p, m, x, y, z, w, h, d) {
  const o = mesh(p, cube, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
function column(p, m, x, y, z, r, h, top = r) {
  return mesh(p, new T.CylinderGeometry(top, r, h, 24), m, x, y, z)
}
function group(x, z, angle) {
  const p = new T.Group()
  scene.add(p)
  p.position.set(x, 0, z)
  p.rotation.y = angle
  return p
}
function facade(base, shutter = false) {
  const c = canvas(256, 320)
  function rect(color, ...a) {
    c.fillStyle = color
    c.fillRect(...a)
  }
  rect('#b4927d', 0, 0, 256, 320)
  for (let i = 0; i < 40; i++)
    for (let j = -1; j < 11; j++) {
      c.globalAlpha = 0.7 + random() * 0.3
      rect(base, j * 25.6 + (i % 2) * 12.8, i * 8, 24.8, 7.3)
    }
  c.globalAlpha = 1
  if (shutter)
    for (let x of [40, 173]) {
      rect('#202f2c', x, 66, 43, 181)
      for (let i = 70; i < 245; i += 5) rect('#3d4942', x, i, 42, 1)
    }
  rect('#53372e', 79, 55, 102, 204)
  rect('#eee4d2', 83, 62, 90, 186)
  const grad = c.createLinearGradient(0, 66, 0, 242)
  grad.addColorStop(0, '#192833')
  grad.addColorStop(0.55, '#536878')
  grad.addColorStop(1, '#263831')
  rect(grad, 89, 68, 78, 174)
  for (let i = 1; i < 3; i++) rect('#ded8c8', 89 + 26 * i, 68, 2, 174)
  for (let i = 1; i < 6; i++)
    rect('#ded8c8', 89, 68 + i * 29, 78, i == 3 ? 5 : 2)
  rect('#fff1d7', 75, 51, 106, 12)
  rect('#fff1d7', 76, 246, 104, 8)
  rect('#38261d88', 76, 254, 104, 5)
  return new T.MeshStandardMaterial({ map: texture(c) })
}
const walls = [
  facade('#88412e'),
  facade('#a25139'),
  facade('#77402f'),
  facade('#bc9873'),
  facade('#944931', true),
]
// USGS grid, cell-centred. Feather the grade around the hand-modelled foundations.
function elevation(x, z) {
  const u = T.MathUtils.clamp(((x + 1400) * 512) / 2800 - 0.5, 0, 510.99),
    v = T.MathUtils.clamp(((z + 1250) * 512) / 2800 - 0.5, 0, 510.99)
  const i = Math.floor(u) + 512 * Math.floor(v),
    a = u % 1,
    b = v % 1
  return (
    ((dem[i] * (1 - a) + dem[i + 1] * a) * (1 - b) +
      (dem[i + 512] * (1 - a) + dem[i + 513] * a) * b) *
    0.01
  )
}
function level(x, z) {
  let h = elevation(x, z)
  for (const [X, Z, w, d] of [
    [0, 0, 45, 42],
    [165, 390, 103, 111],
    [12, 288, 55, 62],
    [150, -158, 42, 54],
    [209, 6, 15, 10],
  ]) {
    const t = Math.max(Math.abs(x - X) - w, Math.abs(z - Z) - d)
    if (t < 29)
      h = T.MathUtils.lerp(
        X === 0 ? 0 : elevation(X, Z),
        h,
        T.MathUtils.smoothstep(t, 0, 29),
      )
  }
  return h
}
function groundMesh() {
  const g = new T.PlaneGeometry(2800, 2800, 512, 512),
    v = g.attributes.position
  for (let i = 0; i < v.count; i++) v.setZ(i, level(v.getX(i), 150 - v.getY(i)))
  g.computeVertexNormals()
  return g
}
// Match the two triangles used by each cell of the terrain mesh.
function grade(x, z) {
  const step = 2800 / 512,
    i = Math.floor((x + 1400) / step) * step - 1400,
    j = Math.floor((z + 1250) / step) * step - 1250
  const u = (x - i) / step,
    v = (z - j) / step
  const a = level(i + step, j),
    b = level(i, j + step)
  return u + v < 1
    ? a * u + b * v + level(i, j) * (1 - u - v)
    : a * (1 - v) + b * (1 - u) + level(i + step, j + step) * (u + v - 1)
}
function tileUv(g, size) {
  const uv = g.attributes.uv,
    v = g.attributes.position
  for (let i = 0; i < v.count; i++)
    uv.setXY(i, v.getX(i) / size, v.getZ(i) / size)
  return g
}

const ground = canvas(4096),
  scale = 4096 / 2800
ground.scale(scale, scale)
ground.translate(1400, 1250)
ground.fillStyle = '#677442'
ground.fillRect(-1400, -1250, 2800, 2800)
function path(r) {
  ground.beginPath()
  for (const [x, z] of r) ground.lineTo(x, z)
}
const fills = {
  wood: '#617643',
  lot: '#828482',
  park: '#627b39',
  pitch: '#53935a',
  water: '#527e89',
  stadium: '#afa89e',
}
for (const t of Object.keys(fills))
  for (const [k, r, n, b] of campus)
    if (k == t) {
      path(r)
      ground.fillStyle = b == 'tennis' ? '#547e89' : fills[k]
      ground.fill()
      if (k == 'pitch') {
        ground.strokeStyle = '#edead2'
        ground.lineWidth = 0.6
        ground.stroke()
      }
      if (k == 'lot') {
        ground.save()
        ground.clip()
        ground.strokeStyle = '#dedace'
        ground.lineWidth = 0.28
        const xs = r.map((q) => q[0]),
          zs = r.map((q) => q[1])
        ground.beginPath()
        for (let z = Math.min(...zs) + 2; z < Math.max(...zs); z += 16)
          for (let x = Math.min(...xs); x < Math.max(...xs); x += 3) {
            ground.moveTo(x, z)
            ground.lineTo(x, z + 10)
          }
        ground.stroke()
        ground.restore()
      }
    }
for (let pass = 0; pass < 3; pass++)
  for (const [k, r, n, h] of campus)
    if (k == 'r' && r.length > 1) {
      const walk = /footway|path|steps|pedestrian|cycleway/.test(h),
        width = walk
          ? 1.9
          : h == 'service'
            ? 4.4
            : /primary|secondary/.test(h)
              ? 11
              : 7
      path(r)
      ground.lineJoin = ground.lineCap = 'round'
      if (pass == 2 && (walk || width < 7)) continue
      ground.strokeStyle =
        pass == 0
          ? '#c7c2ae'
          : pass == 2
            ? '#e5ca83'
            : walk
              ? '#ddcfb7'
              : '#65676a'
      ground.lineWidth = pass == 2 ? 0.22 : width + (pass == 0 ? 1 : 0)
      ground.stroke()
    }
const batches = new Map()
function batch(g, m) {
  if (!batches.has(m)) batches.set(m, [])
  batches.get(m).push(g.index ? g.toNonIndexed() : g)
}
function footprint(r, y, m) {
  const shape = new T.Shape(r.map(([x, z]) => new T.Vector2(x, -z)))
  batch(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0), m)
}
function wall(r, bottom, height, m, floors = 1) {
  const pos = [],
    uv = []
  for (let i = 1; i < r.length; i++) {
    const [x, z] = r[i - 1],
      [X, Z] = r[i],
      count = Math.max(1, Math.round(Math.hypot(x - X, z - Z) / 3.65)),
      y = bottom + height
    pos.push(
      x,
      bottom,
      z,
      X,
      bottom,
      Z,
      X,
      y,
      Z,
      x,
      bottom,
      z,
      X,
      y,
      Z,
      x,
      y,
      z,
    )
    uv.push(0, 0, count, 0, count, floors, 0, 0, count, floors, 0, floors)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  const mat = material(m)
  mat.side = T.DoubleSide
  batch(g, mat)
}
for (const [k, r, n, b, f] of campus)
  if (k == 'b' && r.length >= 4) {
    path(r)
    ground.strokeStyle = '#60583e66'
    ground.lineWidth = 4
    ground.stroke()
    ground.fillStyle = '#695848'
    ground.fill()
    if (n == 'The Lyceum') continue
    if (r[0][0] === 263.2 && r[0][1] === 332.4) {
      wall(r, level(165, 390) - 4, 13, walls[0], 3)
      wall(r, level(165, 390) + 9, 0.65, cream)
      continue
    }
    const base =
      n === 'Ole Miss Student Union'
        ? level(150, -158)
        : r.slice(1).reduce((sum, [x, z]) => sum + level(x, z), 0) /
          (r.length - 1)
    const levels =
        f || (/house|shed|garage|roof/.test(b) ? 1 : b == 'university' ? 3 : 2),
      height = levels * 3.85
    const arena = n.includes('Pavilion at'),
      h = arena ? 22 : height
    wall(
      r,
      base - 4,
      h + 4,
      arena ? walls[2] : walls[Math.floor(random() * 4)],
      arena ? 6 : levels + 1,
    )
    wall(r, base + h, 0.55, 0xf4ead8)
    footprint(r, base + h + 0.55, random() < 0.55 ? 0x78746e : 0x525656)
  }
for (const [m, gs] of batches) mesh(scene, mergeGeometries(gs), m)
batches.clear()
// The Lyceum faces east across the Circle.
// Dimensions estimated from the mapped footprint and the Circle photograph.
const L = group(3.5, 7.4, 1.455)
const white = 0xf6f3ea,
  trim = 0xd6cab7
function masonry(x, y, z, w, h, d) {
  const g = new T.BoxGeometry(w, h, d),
    uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const horizontal = i < 8 ? d : w,
      vertical = i >= 8 && i < 16 ? d : h
    uv.setXY(
      i,
      (uv.getX(i) * horizontal) / 1.34 + x / 1.34,
      (uv.getY(i) * vertical) / 1.34 + (y - h / 2) / 1.34,
    )
  }
  mesh(L, g, brick, x, y, z)
}
function sash(x, y, z, w, h) {
  box(L, glass, x, y, z - 0.14, w, h, 0.05)
  for (const s of [-1, 1]) {
    box(L, white, x + (s * w) / 2, y, z - 0.06, 0.065, h, 0.14)
    box(L, white, x, y + (s * h) / 2, z - 0.05, w + 0.09, 0.08, 0.16)
  }
  box(L, white, x, y, z - 0.07, w, 0.065, 0.08)
  box(L, trim, x, y - h / 2, z, w + 0.24, 0.12, 0.41)
  for (let j = 1; j < 4; j++)
    box(L, white, x - w / 2 + (j * w) / 4, y, z - 0.09, 0.023, h, 0.04)
  for (let j = 1; j < 8; j++)
    box(L, white, x, y - h / 2 + (j * h) / 8, z - 0.09, w, 0.022, 0.035)
}
function wing(x, z, width, depth, height, rows, bays) {
  const front = z + depth / 2,
    pitch = width / bays,
    floor = (height - 1) / rows
  masonry(x, height / 2, z - 0.23, width, height, depth - 0.46)
  masonry(x, 0.5, front - 0.23, width, 1, 0.46)
  for (let j = 0; j < rows; j++) {
    const y = 1 + floor * (j + 0.5),
      h = floor * 0.62,
      w = 1.35
    for (let i = 0; i < bays; i++) {
      const a = x - width / 2 + pitch * (i + 0.5)
      for (const s of [-1, 1]) {
        masonry(
          a + (s * (pitch + w)) / 4,
          y,
          front - 0.23,
          (pitch - w) / 2,
          floor,
          0.46,
        )
        masonry(
          a,
          y + (s * (floor + h)) / 4,
          front - 0.23,
          w,
          (floor - h) / 2,
          0.46,
        )
      }
      if (!(j === 0 && i === 2 && x === 0)) sash(a, y, front, w, h)
    }
  }
  for (const s of [-1, 1]) {
    const side = new T.Group()
    side.position.set(x + (s * width) / 2, 0, z)
    side.rotation.y = (s * Math.PI) / 2
    L.add(side)
    for (let j = 0; j < rows; j++)
      for (let i = 1; i < depth / 4; i++) {
        const a = -depth / 2 + i * 4,
          b = 1 + floor * (j + 0.5)
        box(side, glass, a, b, 0.02, 1.3, 2.3, 0.06)
        for (const q of [-1, 1])
          box(side, white, a + q * 0.65, b, 0.06, 0.08, 2.4, 0.1)
        for (let q = -3; q <= 3; q++)
          box(side, white, a, b + q * 0.385, 0.06, 1.4, 0.04, 0.1)
      }
    consolidate(side)
    column(
      L,
      0x3c3630,
      x + s * (width / 2 - 0.24),
      height / 2,
      front + 0.09,
      0.082,
      height,
    )
  }
  for (const [dy, t, over] of [
    [0, 0.24, 0.21],
    [0.19, 0.13, 0.46],
    [0.33, 0.18, 0.72],
  ])
    box(L, white, x, height + dy, z, width + over, t, depth + over)
  for (const s of [-1, 1]) {
    const slope = 0.17
    box(
      L,
      0x4a4d51,
      x,
      height + 0.48 + (depth * slope) / 4,
      z + (s * depth) / 4,
      width + 0.7,
      0.18,
      depth * 0.51 + 0.45,
    ).rotation.x = s * Math.atan(slope)
  }
}
wing(0, -15, 18, 38, 14.3, 3, 5)
for (const s of [-1, 1]) wing(18 * s, -14, 18, 26, 10.6, 2, 5)
box(L, trim, 0, 0.64, 6, 18, 1.28, 5)
for (let i = 0; i < 8; i++)
  box(L, trim, 0, 1.19 - i * 0.16, 8.65 + i * 0.365, 17, 0.17, 0.38)
for (let i = 0; i < 6; i++) {
  const x = (i - 2.5) * 3.14
  const shaft = new T.CylinderGeometry(0.52, 0.66, 11.54, 120, 1),
    v = shaft.attributes.position
  for (let j = 0; j < v.count; j++) {
    const a = Math.atan2(v.getX(j), v.getZ(j)),
      f = 1 + 0.032 * Math.cos(24 * a)
    v.setXYZ(j, v.getX(j) * f, v.getY(j), v.getZ(j) * f)
  }
  shaft.computeVertexNormals()
  mesh(L, shaft, white, x, 7.58, 7)
  for (const [y, r, h] of [
    [1.45, 0.86, 0.31],
    [1.7, 0.76, 0.18],
    [1.84, 0.72, 0.13],
    [13.32, 0.62, 0.22],
    [13.51, 0.74, 0.18],
    [13.69, 0.79, 0.2],
  ])
    column(L, white, x, y, 7, r, h)
  box(L, white, x, 13.95, 7, 1.85, 0.45, 1.57)
  for (const s of [-1, 1]) {
    mesh(
      L,
      new T.TorusGeometry(0.26, 0.075, 8, 24),
      white,
      x + s * 0.63,
      13.72,
      7.8,
    )
    mesh(L, new T.CircleGeometry(0.2, 24), trim, x + s * 0.63, 13.72, 7.77)
    mesh(
      L,
      new T.TorusGeometry(0.105, 0.04, 6, 16),
      white,
      x + s * 0.63,
      13.72,
      7.8,
    )
  }
}
for (let i = -26; i <= 26; i++)
  box(L, white, i * 0.35, 15.04, 8.85, 0.17, 0.22, 0.24)
for (const s of [-1, 1]) {
  for (let i = 0; i < 5; i++) {
    const ax = s * (10.8 + i * 3.6)
    box(L, 0x35251e, ax, 0.46, -0.98, 1.13, 0.5, 0.06)
    for (let j = -4; j <= 4; j++)
      box(L, 0x594739, ax + j * 0.12, 0.46, -0.936, 0.027, 0.5, 0.045)
  }
}
box(L, cream, 0, 14.63, 6, 18.6, 1.15, 5.5)
box(L, cream, 0, 15.28, 6, 19.4, 0.3, 6)
const triangle = new T.Shape()
triangle.moveTo(-9.6, 0)
triangle.lineTo(0, 3.8)
triangle.lineTo(9.6, 0)
triangle.closePath()
mesh(
  L,
  new T.ExtrudeGeometry(triangle, { depth: 5.6, bevelEnabled: false }),
  0xede3ce,
  0,
  15.42,
  3,
)
for (const s of [-1, 1])
  box(L, cream, s * 4.87, 17.45, 5.9, 10.65, 0.33, 6.4).rotation.z = -s * 0.377
for (let s of [-1, 1]) {
  box(L, trim, s * 4.44, 17.11, 8.65, 9.56, 0.12, 0.22).rotation.z = -s * 0.377
}
box(L, trim, 0, 15.57, 8.74, 18.4, 0.15, 0.28)
const clock = canvas(256)
clock.translate(128, 128)
clock.fillStyle = '#fdf3d9'
clock.fillRect(-128, -128, 256, 256)
clock.fillStyle = '#222329'
for (let i = 0; i < 12; i++) {
  clock.fillRect(-3, -117, 6, 20)
  clock.rotate(tau / 12)
}
clock.rotate(-1.1)
clock.fillRect(-6, -67, 12, 78)
clock.rotate(2.2)
clock.fillRect(-4, -93, 8, 104)
mesh(L, new T.TorusGeometry(1.09, 0.065, 10, 64), 0x604831, 0, 16.95, 8.705)
mesh(L, new T.CircleGeometry(1.13, 48), 0x352e27, 0, 16.95, 8.66)
mesh(
  L,
  new T.CircleGeometry(1, 48),
  new T.MeshStandardMaterial({ map: texture(clock) }),
  0,
  16.95,
  8.69,
)
box(L, 0x392820, 0, 2.88, 4.01, 2.15, 3.32, 0.3)
for (const s of [-1, 1]) {
  box(L, white, s * 1.15, 2.96, 4.18, 0.17, 3.45, 0.25)
  for (let j = 0; j < 3; j++)
    box(L, 0x503324, s * 0.51, 1.84 + j, 4.18, 0.79, 0.81, 0.06)
}
box(L, white, 0, 4.74, 4.14, 2.65, 0.19, 0.36)
box(L, 0x555455, 0, 18, -11, 4, 2, 4)
box(L, white, 0, 19, -11, 4.4, 0.2, 4.4)
box(L, glass, 0, 20.22, -11, 2.55, 2.45, 2.55)
for (let a of [-1, 1])
  for (let b of [-1, 1])
    box(L, white, a * 1.3, 20.24, -11 + b * 1.3, 0.17, 2.45, 0.17)
for (const s of [-1, 1]) {
  box(L, white, 0, 19.94, -11 + s * 2, 4, 0.08, 0.1)
  box(L, white, s * 2, 19.94, -11, 0.1, 0.08, 4)
  for (let j = -10; j <= 10; j++) {
    box(L, white, j * 0.2, 19.5, -11 + s * 2, 0.04, 0.9, 0.04)
    box(L, white, s * 2, 19.5, -11 + j * 0.2, 0.04, 0.9, 0.04)
  }
}
box(L, white, 0, 21.52, -11, 3.12, 0.25, 3.12)
column(L, 0x393632, 0, 22.6, -11, 0.085, 2.3, 0.01)
for (let j = 0; j < 8; j++)
  box(L, 0xb7a78d, 0, 1.23 - j * 0.16, 8.84 + j * 0.365, 17, 0.04, 0.049)
for (let s of [-1, 1]) {
  box(L, 0x392821, s * 0.525, 2.93, 4.224, 0.067, 3.09, 0.04)
  mesh(L, new T.SphereGeometry(0.067, 10, 6), 0xbc9756, s * 0.12, 2.54, 4.29)
}
const slate = new T.MeshStandardMaterial({
  color: 0x4d5559,
  roughness: 0.69,
  metalness: 0.28,
})
function roofSeams(x, z, w, d, h) {
  for (let s of [-1, 1])
    for (let j = 0.4; j < w; j += 0.68) {
      box(
        L,
        slate,
        x - w / 2 + j,
        h + 0.575 + (d * 0.17) / 4,
        z + (s * d) / 4,
        0.042,
        0.058,
        d * 0.512 + 0.4,
      ).rotation.x = s * Math.atan(0.17)
    }
}
roofSeams(0, -15, 18, 38, 14.3)
for (let s of [-1, 1]) roofSeams(s * 18, -14, 18, 26, 10.6)

consolidate(L)
// Curved metal roof and glazed north entrance of the Pavilion
const arenaGroup = group(12, 288, -0.54)
for (let i = -11; i <= 11; i++) {
  const x = i * 4.15,
    y = 22.5 + 9 * (1 - (x / 48) ** 2)
  box(
    arenaGroup,
    i % 2 ? 0x919997 : 0x9ca39e,
    x,
    (y + 22) / 2,
    -1,
    4.16,
    y - 22,
    107,
  )
  box(arenaGroup, 0xb3bbba, x, y, -1, 4.3, 0.32, 107).rotation.z =
    (-18 * x) / 2304
}
for (let j = 7; j < 16; j++) {
  const [x, z] = campus.find((row) => row[2] == 'Pavilion at Ole Miss')[1][j]
  column(scene, cream, x, 11 + level(12, 288), z, 0.86, 22)
}
const ventress = group(209, 6, -0.115)
for (const s of [-1, 1])
  box(ventress, 0x51565b, 0, 14, s * 3, 26, 0.55, 7.7).rotation.x = s * 0.56
column(ventress, 0x95452d, -10, 8, 5, 3.3, 16)
column(ventress, cream, -10, 16, 5, 3.5, 0.6)
column(ventress, 0x40474b, -10, 20, 5, 3.65, 8, 0.09)
// Grove-facing elevation. Bay widths and terrace depth are estimates.
const iron = 0x24292a
const unionGroup = group(170.9, -120.6, 0.604)
function glazing(parent, x, y, z, w, h, n, m) {
  box(parent, glass, x, y, z, w, h, 0.14)
  for (let j = 0; j <= n; j++)
    box(parent, trim, x - w / 2 + (j * w) / n, y, z + 0.105, 0.099, h, 0.14)
  for (let j = 0; j <= m; j++)
    box(parent, trim, x, y - h / 2 + (j * h) / m, z + 0.11, w, 0.1, 0.14)
}
for (let j = 0; j < 4; j++)
  glazing(unionGroup, (j - 1.5) * 9, 5.55, 0.24, 8.35, 10.55, 5, 5)
for (let j = -2; j <= 2; j++) {
  box(unionGroup, 0x843f2d, j * 9, 5.2, 0.47, 1.03, 10.4, 0.84)
  box(unionGroup, 0x813c2b, j * 9, 2.2, 4, 0.94, 4.4, 1.15)
}
box(unionGroup, trim, 0, 3.53, 2.1, 38, 0.78, 4.35)
for (let j = 0; j < 4; j++) {
  box(unionGroup, iron, 0, 4 + j * 0.22, 4, 36, 0.045, 0.045)
}
for (let j = -27; j <= 27; j++)
  box(unionGroup, iron, j * 0.66, 4.25, 4, 0.045, 0.95, 0.045)
for (let j = 0; j < 19; j++)
  box(
    unionGroup,
    trim,
    19 + j * 0.39,
    (19 - j) * 0.1,
    2.64,
    0.42,
    (19 - j) * 0.2,
    4.3,
  )
box(unionGroup, trim, 0, 11, 0, 64, 2.55, 1.56)
box(unionGroup, cream, 0, 12.32, -14, 64.4, 0.32, 30)
box(unionGroup, 0x894c37, 0, 13.45, -15, 58, 2.2, 26)
box(unionGroup, trim, 0, 14.98, -15, 58.5, 1.65, 26.5)
box(unionGroup, 0x595a56, 0, 16.42, -16, 51, 1.34, 21)
const nameplate = canvas(1024, 96)
nameplate.fillStyle = '#e2d8c7'
nameplate.fillRect(0, 0, 1024, 96)
nameplate.fillStyle = '#203048'
nameplate.textAlign = 'center'
nameplate.font = '50px Georgia'
nameplate.fillText('O L E   M I S S   S T U D E N T   U N I O N', 512, 65)
mesh(
  unionGroup,
  new T.PlaneGeometry(17, 1.6),
  new T.MeshStandardMaterial({ map: texture(nameplate) }),
  0,
  11,
  0.8,
)
const library = group(-77.9, -1.5, 1.454)
const libraryOutline = campus.find(
  (row) => row[2] === 'John Davis Williams Library',
)[1]
library.position.y =
  libraryOutline.slice(1).reduce((sum, [u, v]) => sum + level(u, v), 0) /
  (libraryOutline.length - 1)
for (let s of [-1, 1]) {
  for (let j = 0; j < 4; j++) {
    const x = s * (8 + j * 4.2)
    box(library, trim, x, 5.58, 0.25, 0.46, 11.1, 0.61)
  }
}
for (let j = -2; j <= 2; j++)
  glazing(library, j * 2.75, 4.8, 0.23, 2.44, 9, 2, 5)
box(library, cream, 0, 10.55, 0.27, 16, 1.9, 1.3)
box(library, trim, 0, 11.96, 0.28, 48.5, 0.57, 1.35)
for (let j = 0; j < 5; j++)
  box(library, trim, 0, 0.45 - j * 0.09, 1 + j * 0.36, 15, 0.9 - j * 0.18, 0.52)
for (let j = 0; j < 3; j++) {
  box(library, 0x817f74, -9 + j * 11, 13, -28, 9, 1.8, 11)
  for (let i = 0; i < 6; i++)
    box(library, 0x555854, -9 + j * 11, 14, -32 + i * 1.55, 8, 0.24, 0.5)
}
consolidate(library)
// Football field and tiered stands
const S = group(165.5, 390, -0.575)
const turf = canvas(512, 1152)
for (let j = 0; j < 24; j++) {
  turf.fillStyle = j < 2 || j >= 22 ? '#132e53' : j % 2 ? '#508644' : '#588f48'
  turf.fillRect(0, j * 48, 512, 48)
  if (j >= 2 && j <= 22) {
    turf.fillStyle = 'white'
    turf.fillRect(0, j * 48, 512, 2)
  }
}
turf.textAlign = 'center'
turf.fillStyle = 'white'
turf.font = 'bold italic 68px Georgia'
for (let i = 0; i < 2; i++) {
  turf.fillText('OLE MISS', 256, 72)
  turf.translate(512, 1152)
  turf.rotate(Math.PI)
}
turf.fillStyle = '#bd2337'
turf.font = 'bold italic 48px Georgia'
turf.fillText('Ole Miss', 256, 590)
mesh(
  S,
  new T.PlaneGeometry(49, 110),
  new T.MeshStandardMaterial({ map: texture(turf) }),
  0,
  0.18,
  0,
).rotation.x = -Math.PI / 2
for (const s of [-1, 1]) {
  for (let i = 0; i < 22; i++) {
    const m = i % 7 === 0 ? navy : i % 7 === 1 ? 0xb14041 : 0xb7bab9
    box(S, m, s * (32 + i * 2), i * 0.61 + 0.52, 0, 2.1, i * 1.22 + 1, 136)
    box(S, m, 0, i * 0.43 + 0.5, s * (69 + i * 1.5), 100, 1 + i * 0.86, 1.55)
  }
  box(S, 0x913f2a, s * 76, 13, 0, 4, 26, 136)
  box(S, cream, s * 73, 29, 0, 12, 7, 98)
  box(S, navy, s * 66.9, 29, 0, 0.4, 4, 96)
  box(S, 0xe2b831, 0, 1.7, s * 55, 0.17, 3.4, 0.17)
  box(S, 0xe2b831, 0, 3.4, s * 55, 6, 0.18, 0.18)
  for (const x of [-3, 3]) box(S, 0xe2b831, x, 7, s * 55, 0.15, 7, 0.15)
}
box(S, navy, 0, 25, -94, 42, 18, 3)
box(S, 0xba2836, 0, 34, -94, 43, 1, 4)
// Sample planted areas from the ground drawing, keeping trunks off the paths.
const mask = ground.getImageData(0, 0, 4096, 4096).data
const trees = [],
  occupied = new Set()
for (let i = 0; i < 48000; i++) {
  const near = i < 6500,
    x = near ? random() * 660 - 150 : random() * 2450 - 1250,
    z = near ? random() * 450 - 215 : random() * 2300 - 980
  const tone =
    mask[
      4 *
        (Math.floor((z + 1250) * scale) * 4096 + Math.floor((x + 1400) * scale))
    ]
  if (
    ![103, 98, 97].includes(tone) ||
    (Math.abs(z - 8 - x * 0.11) < 27 && x > -40 && x < 78) ||
    (x > -33 && x < 14 && Math.abs(z - 5) < 34)
  )
    continue
  if ((tone == 103 && random() < 0.86) || (tone == 98 && random() < 0.41))
    continue
  const id = Math.floor(x / 10) + 1000 * Math.floor(z / 10)
  if (
    occupied.has(id) ||
    (x > 207 && x < 247 && Math.abs(z + 114 - (x - 219) * 1.08) < 6)
  )
    continue
  occupied.add(id)
  const r = 3.4 + random() * 3.6
  const terraceDistance = (x - 171) * 0.57 + (z + 121) * 0.82
  const alongTerrace = (x - 171) * 0.82 - (z + 121) * 0.57
  if (
    Math.abs(alongTerrace) < 30 &&
    terraceDistance > -5 &&
    terraceDistance < 31
  )
    continue
  trees.push([x, z, r])
  const shade = ground.createRadialGradient(x, z, 0, x, z, r * 1.6)
  shade.addColorStop(0, '#14200992')
  shade.addColorStop(1, '#25301900')
  ground.fillStyle = shade
  ground.fillRect(x - 2 * r, z - 2 * r, 4 * r, 4 * r)
}
const dummy = new T.Object3D()
// Crossed foliage sprays, with branch structure in nearby cells.
// A shared travelling gust field bends tips more than their attachment points.
const windTime = { value: 0 }
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const breeze = `
uniform float windTime;
float gust(vec2 p){
 return .52*sin(dot(p,vec2(.55,.32))-windTime*1.45)+.28*sin(dot(p,vec2(-1.6,.64))-windTime*2.1)+.2*sin(p.x*3.7+windTime*3.35);
}
`
function vegetationShader(mat, isGrass) {
  mat.customProgramCacheKey = () => (isGrass ? 'meadow-v1' : 'foliage-v1')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windTime
    shader.vertexShader =
      breeze +
      'varying vec2 plant;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec3 root=instanceMatrix[3].xyz;
 float tip=clamp(position.y+.5,0.,1.);
 float wave=gust(root.xz+position.xz);
 float variation=.5+.5*sin(root.x*2.74+root.z*5.1);
 plant=vec2(tip,variation);
 vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
 ${
   isGrass
     ? `
 mvPosition.xz+=vec2(.07,.037)*tip*tip*(.28+wave);
 `
     : `
 float reach=clamp(length(instanceMatrix[0].xyz)*.33,.1,1.);
 mvPosition.xz+=vec2(.13,.052)*reach*wave*(.36+.64*tip);
 mvPosition.y+=.035*sin(windTime*2.3+root.z+position.x*3.)*reach;
 `
 }
 mvPosition=modelViewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;
 `,
      )
    shader.fragmentShader =
      'varying vec2 plant;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          `
 #include <normal_fragment_begin>
 normal=normalize(normal*${isGrass ? '.22' : '.38'}+mat3(viewMatrix)*vec3(0.,1.,0.));
 `,
        )
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 ${
   isGrass
     ? `
 diffuseColor.rgb*=mix(vec3(.38,.46,.29),vec3(1.45,1.42,.95),plant.x)*(.76+.43*plant.y);
 `
     : `
 diffuseColor.rgb*=mix(vec3(.67,.77,.78),vec3(1.38,1.25,.94),plant.x)*(.85+.29*plant.y);
 `
 }
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 outgoingLight+=diffuseColor.rgb*vec3(.22,.21,.085)*plant.x;
 #include <opaque_fragment>
 `,
        )
  }
}
// Shaded leaf clusters with tapered silhouettes and sunlit midribs.
function foliage() {
  const c = canvas(1024)
  for (let i = 0; i < 125; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 387,
      x = 512 + Math.cos(a) * r,
      y = 512 + Math.sin(a) * r
    const shade = 42 + random() * 23 - y * 0.016
    for (let j = 0; j < 91; j++) {
      const t = random() * tau,
        d = Math.sqrt(random()) * 115
      c.save()
      c.translate(x + Math.cos(t) * d, y + Math.sin(t) * d * 0.84)
      c.rotate(t + random() - 0.5)
      const l = 9 + random() * 22,
        w = l * (0.23 + random() * 0.17),
        lit = shade + random() * 18
      c.fillStyle = 'hsl(' + (68 + random() * 30) + ',29%,' + lit + '%)'
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(l * 0.42, w, l, 0)
      c.quadraticCurveTo(l * 0.55, -w, 0, 0)
      c.fill()
      c.strokeStyle = '#f9ffd54d'
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(l * 0.85, 0)
      c.stroke()
      c.restore()
    }
  }
  return texture(c)
}
const leaves = new T.MeshStandardMaterial({
  map: foliage(),
  side: T.DoubleSide,
  alphaTest: 0.46,
  roughness: 0.93,
})
vegetationShader(leaves, false)

const trunk = new T.MeshStandardMaterial({ color: 0x56402e })
const bladeGeo = new T.PlaneGeometry(1, 1),
  stick = new T.CylinderGeometry(0.54, 1, 1, 6)
const chunks = new Map()
for (const tree of trees) {
  const key = Math.floor(tree[0] / 140) + ':' + Math.floor(tree[1] / 140)
  if (!chunks.has(key)) chunks.set(key, [])
  chunks.get(key).push(tree)
}
function addSet(parent, geo, mat, items, cast = true) {
  if (!items.length) return
  const set = new T.InstancedMesh(geo, mat, items.length)
  items.forEach(([x, y, z, w, h, d, a, b, color], i) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(b, a, 0, 'YXZ')
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    set.setMatrixAt(i, dummy.matrix)
    if (color) set.setColorAt(i, new T.Color(color))
  })
  set.castShadow = cast
  set.receiveShadow = true
  parent.add(set)
}
const forest = []
const groveTrees = []
for (const [key, list] of chunks) {
  const [x, z] = key.split(':').map((v) => Number(v) * 140 + 70)
  const cell = new T.Group(),
    near = new T.Group(),
    far = new T.Group()
  scene.add(cell)
  cell.add(near, far)
  forest.push({ x, z, cell, near, far })
  const stems = [],
    limbs = [],
    sprays = [],
    distant = []
  for (const [a, b, r] of list) {
    const h = level(a, b),
      species = Math.floor(random() * 3)
    const tone = [0x587539, 0x748448, 0x436642][species],
      spread = [1.22, 1, 0.78][species]
    if (Math.hypot(a - 222, b + 109) < 43) {
      groveTrees.push([a, b, r])
      // Preserve the seeded distribution of the remaining trees.
      for (let j = 0; j < 20; j++) random()
      continue
    }
    stems.push([a, h + r * 0.76, b, 0.069 * r, 1.6 * r, 0.069 * r, 0, 0])
    for (let j = 0; j < 2; j++)
      distant.push([
        a,
        h + 1.77 * r,
        b,
        r * 2.72 * spread,
        r * 2.7,
        1,
        j * 1.57,
        0.15,
        tone,
      ])
    for (let j = 0; j < 10; j++) {
      const t = j * 2.4,
        dx = Math.sin(t) * r * spread,
        dz = Math.cos(t) * r * spread
      const y = h + r * (1.36 + j * 0.115),
        d = (1 - j * 0.074) * 0.85
      if (j < 6)
        limbs.push([
          a + dx * 0.32,
          y - r * 0.39,
          b + dz * 0.32,
          0.034 * r,
          r * 1.05,
          0.034 * r,
          t,
          0.78,
        ])
      for (let i = 0; i < 2; i++)
        sprays.push([
          a + dx * d,
          y,
          b + dz * d,
          r * 1.68 * spread,
          r * 1.42,
          1,
          t + i * 1.57,
          random() * 0.9 - 0.35,
          tone,
        ])
    }
  }
  addSet(cell, stick, trunk, stems)
  addSet(near, stick, trunk, limbs)
  addSet(near, bladeGeo, leaves, sprays)
  addSet(far, bladeGeo, leaves, distant, false)
}
function forestLOD() {
  for (const { x, z, cell, near, far } of forest) {
    const dist = Math.hypot(
      camera.position.x - x,
      camera.position.z - z,
      camera.position.y * 0.8,
    )
    cell.visible = dist < Math.max(850, controls.getDistance() * 1.8)
    near.visible = dist < 290
    far.visible = !near.visible
  }
}
// Broad live-oak silhouettes along the approach. Each fork tapers into smaller sprays.
const contact = canvas(128)
const falloff = contact.createRadialGradient(64, 64, 0, 64, 64, 64)
falloff.addColorStop(0, '#100a03e0')
falloff.addColorStop(0.33, '#1d1009a0')
falloff.addColorStop(1, '#30251300')
contact.fillStyle = falloff
contact.fillRect(0, 0, 128, 128)
const earthShade = new T.MeshBasicMaterial({
  map: texture(contact),
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
})
const soil = []
const specimens = new T.Group()
scene.add(specimens)
const limbsGeo = [],
  clusters = []
const bark = canvas(512)
bark.fillStyle = '#625247'
bark.fillRect(0, 0, 512, 512)
for (let i = 0; i < 5700; i++) {
  const x = random() * 512,
    y = random() * 512
  bark.beginPath()
  bark.moveTo(x, y)
  bark.lineTo(x + random() * 6 - 3, y + random() * 68)
  bark.strokeStyle = random() > 0.5 ? '#271d1847' : '#a595772f'
  bark.lineWidth = random() * 3.4
  bark.stroke()
}
const barkMap = texture(bark)
function branch(p, q, r, end) {
  const d = q.clone().sub(p)
  const geo = new T.CylinderGeometry(end, r, d.length() + r * 0.21, 9)
  geo.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      d.normalize(),
    ),
  )
  const mid = p.clone().lerp(q, 0.5)
  limbsGeo.push(geo.translate(mid.x, mid.y, mid.z))
}
function fork(p, angle, pitch, length, radius, depth) {
  const q = p
    .clone()
    .addScaledVector(
      new T.Vector3(Math.cos(angle), pitch, Math.sin(angle)).normalize(),
      length,
    )
  branch(p, q, radius, radius * 0.65)
  if (depth <= 1) {
    for (let j = 0; j < 5; j++) {
      const scale = 1.08 + random() * 2.03
      clusters.push([
        q.x + random() * 1.95 - 0.975,
        q.y + random() * 1.53 - 0.62,
        q.z + random() * 1.95 - 0.975,
        scale,
        scale * 0.85,
        1,
        random() * tau,
        random() * 2 - 1,
        [0x627738, 0x788a40, 0x47612c, 0x91a050][j % 4],
      ])
    }
  }
  if (depth > 0)
    for (const s of [-1, 1])
      fork(
        q,
        angle + s * (0.25 + random() * 0.78),
        pitch * 0.5 + random() * 0.95 - 0.22,
        length * (0.6 + random() * 0.19),
        radius * 0.57,
        depth - 1,
      )
}
for (const [x, z, r] of [
  [30, -4.2, 1.02],
  [30, 27.6, 1.03],
  [27, -16, 1.13],
  [25, 37, 1.25],
  [-8, 40, 1],
  [-6, -33, 1.1],
]) {
  const root = new T.Vector3(x, grade(x, z) - 0.2, z)
  soil.push([x, grade(x, z) + 0.068, z, 5, 5, 1, 0, -Math.PI / 2])
  let start = root
  for (let j = 0; j < 6; j++) {
    const next = start
      .clone()
      .add(new T.Vector3(random() * 0.4 - 0.2, 1.36 * r, random() * 0.4 - 0.2))
    branch(start, next, r * (0.77 - 0.072 * j), r * (0.67 - 0.072 * j))
    if (j >= 2)
      for (let k = 0; k < 3; k++)
        fork(
          next,
          j * 1.79 + (k * tau) / 3,
          0.38 + random() * 0.86,
          3.5 * r,
          0.32 * r,
          4,
        )
    start = next
  }
  for (let j = 0; j < 9; j++)
    branch(
      root.clone().add(new T.Vector3(0, 1, 0)),
      root
        .clone()
        .add(
          new T.Vector3(Math.sin(j * 2.4) * 1.7, 0.16, Math.cos(j * 2.4) * 1.7),
        ),
      0.27,
      0.13,
    )
}
const groveWood = new T.Group()
scene.add(groveWood)
const startIndex = limbsGeo.length,
  leafIndex = clusters.length
for (const [x, z, r] of groveTrees) {
  const base = new T.Vector3(x, grade(x, z) - 0.1, z)
  const crown = base
    .clone()
    .add(new T.Vector3(random() - 0.5, r * 0.85, random() - 0.5))
  soil.push([x, grade(x, z) + 0.083, z, r * 0.8, r * 0.8, 1, 0, -Math.PI / 2])
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.41 + x
    const tip = base
      .clone()
      .add(
        new T.Vector3(
          Math.cos(angle) * r * 0.22,
          0.09,
          Math.sin(angle) * r * 0.22,
        ),
      )
    branch(
      base.clone().add(new T.Vector3(0, r * 0.18, 0)),
      tip,
      0.036 * r,
      0.013 * r,
    )
  }
  branch(base, crown, r * 0.098, r * 0.055)
  for (let j = 0; j < 7; j++)
    fork(crown, j * 2.4, 0.63 + random() * 1.7, r * 0.57, r * 0.052, 2)
}
mesh(
  groveWood,
  mergeGeometries(limbsGeo.splice(startIndex)),
  new T.MeshStandardMaterial({ map: barkMap, roughness: 1 }),
)
addSet(groveWood, bladeGeo, leaves, clusters.splice(leafIndex))
mesh(
  specimens,
  mergeGeometries(limbsGeo),
  new T.MeshStandardMaterial({
    map: barkMap,
    bumpMap: barkMap,
    bumpScale: 0.085,
    roughness: 1,
  }),
)
addSet(specimens, bladeGeo, leaves, clusters)

for (const z of [4.4, 16.8])
  soil.push([30.25, 0.068, z, 2.3, 3.7, 1, 0, -Math.PI / 2])
addSet(scene, bladeGeo, earthShade, soil, false)
const smallPlants = new T.Group()
scene.add(smallPlants)
const blades = [],
  hedge = [],
  litter = [],
  petals = []
for (let i = 0; i < 110000; i++) {
  const x = random() * 41 + 7,
    z = random() * 59 - 22
  if (Math.abs(x - 18 + 0.094 * (z - 8)) < 4.45) continue
  const col =
    mask[
      4 *
        (Math.floor((z + 1250) * scale) * 4096 + Math.floor((x + 1400) * scale))
    ]
  if (
    ![103, 98].includes(col) ||
    Math.abs(z - 6.83 - x * 0.11) < 1.96 ||
    (x < 12 && Math.abs(z - 7) < 12)
  )
    continue
  blades.push([
    x,
    0.072,
    z,
    0.016 + random() * 0.013,
    0.055 + random() * 0.105,
    1,
    random() * tau,
    random() - 0.5,
    random() > 0.5 ? 0x72843b : 0x50662c,
  ])
  if (random() < 0.024)
    litter.push([
      x,
      0.056,
      z,
      0.095,
      0.05,
      0.1,
      random() * tau,
      -1.58,
      0x966530,
    ])
}
const grassMat = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  roughness: 1,
})
const grassBladeMaterial = grassMat.clone()
vegetationShader(grassBladeMaterial, true)
const grassGeo = new T.BufferGeometry()
grassGeo.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      -0.5, -0.5, 0, 0.5, -0.5, 0, -0.3, 0.05, 0.006, 0.5, -0.5, 0, 0.28, 0.05,
      0.006, -0.3, 0.05, 0.006, -0.3, 0.05, 0.006, 0.28, 0.05, 0.006, 0.05, 0.5,
      0.023,
    ],
    3,
  ),
)
grassGeo.computeVertexNormals()
addSet(smallPlants, grassGeo, grassBladeMaterial, blades, false)
addSet(smallPlants, bladeGeo, grassMat, litter, false)
for (let s of [-1, 1]) {
  box(L, 0x49311e, s * 18, 0.046, 0.4, 16, 0.07, 2)
  for (let j = 0; j < 220; j++) {
    const x = 3.5 + Math.cos(1.455) * s * (10 + j / 14) + random() * 1.5,
      z = 7.4 - s * (10 + j / 14)
    hedge.push([x, 0.42, z, 1.35, 1.05, 1, random() * tau, 0.3, 0x42662d])
    petals.push([
      x + 0.6,
      0.6 + random() * 0.2,
      z,
      0.105,
      0.09,
      0.1,
      random() * tau,
      0.4,
      j % 2 ? 0xc14756 : 0xf2caba,
    ])
  }
}
addSet(smallPlants, bladeGeo, leaves, hedge)
addSet(smallPlants, new T.IcosahedronGeometry(0.5), grassMat, petals, false)
const grain = canvas(512)
const pixels = grain.createImageData(512, 512)
for (let i = 0; i < pixels.data.length; i += 4) {
  const value = 165 + random() * 90
  pixels.data.set([value, value, value, 255], i)
}
grain.putImageData(pixels, 0, 0)
const detail = texture(grain)
detail.repeat.setScalar(128)
const lawn = mesh(
  scene,
  groundMesh(),
  new T.MeshStandardMaterial({
    map: texture(ground),
    aoMap: detail,
    aoMapIntensity: 0.25,
  }),
  0,
  0,
  150,
)
lawn.geometry.setAttribute('uv1', lawn.geometry.attributes.uv)
lawn.rotation.x = -Math.PI / 2
lawn.castShadow = false
// Break up repetition in the scanned turf with broad growth bands and fine patches.
function terrainTint(mat, local) {
  mat.customProgramCacheKey = () => (local ? 'turf' : 'campus')
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 field;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 field=(modelMatrix*vec4(position,1.)).xz;
 `,
      )
    shader.fragmentShader =
      'varying vec2 field;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec2 p=field;
 float patchiness=sin(p.x*.36+sin(p.y*.7))*cos(p.y*.33)+.48*sin(dot(p,vec2(1.8,1.29)))+.24*sin(p.x*7.1+sin(p.y*4.1));
 float meadowMask=${local ? '1.' : 'smoothstep(.003,.035,diffuseColor.g-diffuseColor.r)'};
 diffuseColor.rgb*=1.+meadowMask*(vec3(.13,.083,.035)*patchiness+.045*sin(p.y*2.4+p.x*.3));
 `,
      )
  }
}
terrainTint(meadow, true)
terrainTint(lawn.material, false)

// Local lawn and the paths around University Circle.
cement.color.multiplyScalar(3.2)
meadow.color.multiplyScalar(1.72)
paving.color.multiplyScalar(1.4)
// Thin asphalt slabs follow the height field at mapped parking-lot boundaries.
for (const [kind, ring] of campus) {
  if (kind !== 'lot' || ring.length < 4) continue
  const pts = ring.slice(0, -1).map(([x, z]) => new T.Vector2(x, z))
  const positions = []
  function addTriangle(a, b, c, depth) {
    if (
      depth < 6 &&
      Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) > 10
    ) {
      const ab = a.clone().lerp(b, 0.5),
        bc = b.clone().lerp(c, 0.5),
        ca = c.clone().lerp(a, 0.5)
      for (const tri of [
        [a, ab, ca],
        [b, bc, ab],
        [c, ca, bc],
        [ab, bc, ca],
      ])
        addTriangle(...tri, depth + 1)
    } else
      for (const { x, y: z } of [a, b, c])
        positions.push(x, grade(x, z) + 0.037, z)
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, []))
    addTriangle(pts[a], pts[b], pts[c], 0)
  if (!positions.length) continue
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  geo.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      new Float32Array((positions.length * 2) / 3),
      2,
    ),
  )
  batch(tileUv(geo, 4), paving)
}
const park = new T.Group()
// Keep the high-density understory near the Walk inside its own culling volume.
const undergrowth = new T.Group()
scene.add(undergrowth)
const sprouts = [],
  dropped = []
const leafShape = new T.Shape()
leafShape.moveTo(0, -0.5)
leafShape.quadraticCurveTo(0.78, 0, 0, 0.5)
leafShape.quadraticCurveTo(-0.78, 0, 0, -0.5)
const leafLitter = new T.ShapeGeometry(leafShape, 4)
for (let j = 0; j < 65000; j++) {
  const u = random() * 68 - 17,
    side = random() > 0.5 ? 1 : -1,
    v = side * (2.58 + random() * 15)
  const x = 219 + 0.68 * u - 0.735 * v,
    z = -114 + 0.735 * u + 0.68 * v
  const pixel =
    4 * (Math.floor((z + 1250) * scale) * 4096 + Math.floor((x + 1400) * scale))
  if (![98, 103].includes(mask[pixel]) || u < -6) continue
  sprouts.push([
    x,
    grade(x, z) + 0.045,
    z,
    0.033,
    0.1 + random() * 0.14,
    1,
    random() * tau,
    random() - 0.5,
    random() > 0.5 ? 0x76853e : 0x53602c,
  ])
}
for (let j = 0; j < 620; j++) {
  const u = random() * 44 - 10,
    v = (random() > 0.5 ? 1 : -1) * (2.1 - Math.pow(random(), 4) * 2)
  const x = 219 + 0.68 * u - 0.735 * v,
    z = -114 + 0.735 * u + 0.68 * v
  dropped.push([
    x,
    grade(x, z) + 0.233,
    z,
    0.088,
    0.085 + random() * 0.102,
    1,
    random() * tau,
    -1.49,
    [0x9b612e, 0xbe8b3b, 0x9c7737][j % 3],
  ])
}
addSet(undergrowth, grassGeo, grassBladeMaterial, sprouts, false)
addSet(undergrowth, leafLitter, grassMat, dropped, false)
const scattered = []
for (let i = 0; i < 150; i++) {
  const x = 23 + random() * 20,
    z =
      9.2 +
      (x - 21.55) * 0.11 +
      (random() > 0.5 ? 1 : -1) * (1.73 - random() ** 4 * 1.58)
  scattered.push([
    x,
    0.16,
    z,
    0.071,
    0.088 + random() * 0.07,
    1,
    random() * tau,
    -1.48,
    i % 2 ? 0x925128 : 0xc89e45,
  ])
}
addSet(smallPlants, leafLitter, grassMat, scattered, false)
for (let x = 22; x < 44; x += 2.6) {
  box(
    park,
    0x665544,
    x,
    0.148,
    9.2 + (x - 21.55) * 0.11,
    0.018,
    0.004,
    3.69,
  ).rotation.y = -0.11
}

scene.add(park)
const patch = new T.PlaneGeometry(91, 82, 220, 200).rotateX(-Math.PI / 2)
tileUv(patch, 2.51)
const edge = canvas(256)
const alpha = edge.createImageData(256, 256)
for (let i = 0; i < 65536; i++) {
  const x = i % 256,
    y = i >> 8
  const v = Math.min(255, Math.min(x, y, 255 - x, 255 - y) * 9)
  alpha.data.set([v, v, v, 255], i * 4)
}
edge.putImageData(alpha, 0, 0)
meadow.alphaMap = texture(edge)
meadow.transparent = true
const patchUV = patch.attributes.uv.clone()
meadow.alphaMap.channel = 1
for (let i = 0; i < patchUV.count; i++)
  patchUV.setXY(
    i,
    patch.attributes.position.getX(i) / 91 + 0.5,
    patch.attributes.position.getZ(i) / 82 + 0.5,
  )
patch.setAttribute('uv1', patchUV)
meadow.displacementMap = load('grass_ground_disp')
meadow.displacementScale = 0.025
mesh(scene, patch, meadow, 0, 0.024, 0).castShadow = false
function ribbon(r, width, y, m, offset = 0) {
  const pos = [],
    uv = []
  let dist = 0
  for (let i = 0; i < r.length; i++) {
    const [x, z] = r[i],
      [a, b] = r[Math.max(i - 1, 0)],
      [c, d] = r[Math.min(r.length - 1, i + 1)]
    const len = Math.hypot(c - a, d - b) || 1
    dist += Math.hypot(x - a, z - b)
    for (const s of [-1, 1]) {
      const t = (width * s) / 2 + offset
      const X = x + ((d - b) * t) / len,
        Z = z - ((c - a) * t) / len
      pos.push(X, grade(X, Z) + y, Z)
      uv.push(((s + 1) * width) / 5, dist / 2.5)
    }
  }
  const g = new T.BufferGeometry(),
    idx = []
  for (let i = 2; i < pos.length / 3; i += 2)
    idx.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  m.side = T.DoubleSide
  batch(g, m)
}
for (const [k, r, n, h] of campus)
  if (k === 'r' && r.length > 1 && r.some(([x, z]) => Math.hypot(x, z) < 550)) {
    const walk = /footway|path|steps|pedestrian|cycleway/.test(h),
      w = walk
        ? 2.05
        : h == 'service'
          ? 4.4
          : /primary|secondary/.test(h)
            ? 11
            : 7
    const points = []
    for (let i = 1; i < r.length; i++) {
      const [x, z] = r[i - 1],
        [X, Z] = r[i],
        count = Math.ceil(Math.hypot(X - x, Z - z) / 1.6)
      for (let j = 0; j < count; j++)
        points.push([x + ((X - x) * j) / count, z + ((Z - z) * j) / count])
    }
    points.push(r.at(-1))
    if (
      points.length < 2 ||
      (walk && points.some(([x, z]) => x === 18 && z === 8.6))
    )
      continue
    ribbon(points, w, walk ? 0.108 : 0.081, walk ? cement : paving)
    if (!walk)
      for (let s of [-1, 1]) ribbon(points, 0.23, 0.151, cement, s * w * 0.5)
  }
for (const [m, gs] of batches) {
  const o = mesh(scene, mergeGeometries(gs), m)
  o.castShadow = false
}
batches.clear()
ribbon(
  [
    [11, 7.8],
    [14.6, 8.2],
  ],
  16.7,
  0.127,
  cement,
)
ribbon(
  [
    [21.55, 9.2],
    [42, 11.45],
    [48, 12.1],
  ],
  3.7,
  0.146,
  cement,
)
for (const [m, gs] of batches) mesh(park, mergeGeometries(gs), m)
batches.clear()
for (const s of [-1, 1]) {
  const x = 24,
    z = 9.7 + s * 12.8
  column(park, iron, x, 2.44, z, 0.086, 4.8, 0.058)
  for (const [y, r, h] of [
    [0.43, 0.18, 0.83],
    [0.87, 0.14, 0.12],
    [4.63, 0.18, 0.25],
    [5.4, 0.23, 0.13],
  ])
    column(park, iron, x, y, z, r, h)
  mesh(park, new T.SphereGeometry(0.34, 14, 9), 0xffefd1, x, 5, z)
  for (const t of [-1, 1]) {
    const a = s * 8.15
    column(L, iron, a, 0.92 + t * 0.45, 10 - t * 1.14, 0.037, 1.01)
  }
  box(L, iron, s * 8.15, 1.47, 10, 0.08, 0.082, 3.03).rotation.x = 0.41
  const bz = 10.6 + s * 6.2
  for (let i = 0; i < 5; i++)
    box(park, 0x442819, 30 + i * 0.12, 0.56, bz, 0.105, 0.075, 2.1)
  for (let i = 0; i < 4; i++)
    box(park, 0x442819, 30.52 + i * 0.025, 0.7 + i * 0.115, bz, 0.08, 0.09, 2.1)
  for (const t of [-1, 1])
    box(park, iron, 30.23, 0.32, bz + t * 0.77, 0.45, 0.53, 0.085)
  if (s > 0)
    for (let j = 0; j < 5; j++)
      mesh(
        park,
        new T.TorusGeometry(0.38, 0.029, 6, 20, Math.PI),
        iron,
        12 + j,
        0.67,
        32,
      ).rotation.y = Math.PI / 2
}
for (let j = 0; j < 5; j++)
  for (const s of [-1, 1])
    column(park, iron, 12 + j, 0.36, 32 + s * 0.38, 0.029, 0.62)
const board = canvas(512, 192)
board.fillStyle = '#112842'
board.fillRect(0, 0, 512, 192)
board.fillStyle = '#fff8e9'
board.textAlign = 'center'
board.font = '54px Georgia'
board.fillText('The Lyceum', 256, 96)
board.font = '21px Georgia'
board.fillText('UNIVERSITY OF MISSISSIPPI', 256, 145)
mesh(
  park,
  new T.PlaneGeometry(2.3, 0.86),
  new T.MeshStandardMaterial({ map: texture(board) }),
  12,
  1.18,
  -4,
).rotation.y = 1.45
for (const z of [-5, -3]) column(park, iron, 12, 0.8, z, 0.045, 1.58)
consolidate(park)

for (const g of [S, unionGroup, arenaGroup, ventress])
  g.position.y = level(g.position.x, g.position.z)
consolidate(S)
consolidate(arenaGroup)
consolidate(unionGroup)
consolidate(ventress)
// Approximate the arch at the north end of the mapped diagonal Grove path.
const arch = group(219, -114, -2.38)
arch.position.y = grade(219, -114)
const walkBrick = brick.clone()
walkBrick.color.set(0xc6a8a1)
Promise.all(pending).then(() => {
  for (const key of ['map', 'normalMap', 'roughnessMap', 'aoMap'])
    walkBrick[key] = brick[key]
  walkBrick.needsUpdate = true
})
const promenade = []
for (let j = -11; j <= 36; j++)
  promenade.push([219 + j * 0.68, -114 + j * 0.735])
ribbon(promenade, 4.45, 0.205, walkBrick)
for (let s of [-1, 1]) ribbon(promenade, 0.22, 0.21, cement, s * 2.28)
for (const [mat, gs] of batches)
  mesh(scene, mergeGeometries(gs), mat).castShadow = false
batches.clear()
const letters = canvas(1024, 128)
letters.fillStyle = '#14273b'
letters.fillRect(0, 0, 1024, 128)
letters.textAlign = 'center'
letters.fillStyle = '#faf6e8'
letters.font = 'bold 72px Georgia'
letters.fillText('WALK OF CHAMPIONS', 512, 90)
for (const s of [-1, 1]) {
  box(arch, brick, s * 3, 1.9, 0, 0.78, 4.1, 0.78)
  for (let j = 0; j < 3; j++)
    box(
      arch,
      cream,
      s * 3,
      3.89 + j * 0.13,
      0,
      1.05 - j * 0.1,
      0.14,
      1.05 - j * 0.1,
    )
  column(arch, cream, s * 3, 4.38, 0, 0.15, 0.34)
  mesh(arch, new T.SphereGeometry(0.24, 14, 10), cream, s * 3, 4.65, 0)
}
box(arch, navy, 0, 3.44, 0, 5.4, 0.69, 0.24)
for (let j = 0; j <= 20; j++) {
  const x = (j - 10) * 0.255,
    y = 1 - (x * x) / 7
  box(arch, iron, x, 3.8 + y * 0.47, 0, 0.035, 0.94 * y, 0.055)
}
for (let s of [-1, 1])
  mesh(
    arch,
    new T.PlaneGeometry(5.24, 0.65),
    new T.MeshStandardMaterial({ map: texture(letters) }),
    0,
    3.44,
    s * 0.125,
  ).rotation.y = s > 0 ? 0 : Math.PI
consolidate(arch)
const stadiumDetails = group(165.5, 390, -0.575)
stadiumDetails.position.y = S.position.y
for (const s of [-1, 1]) {
  for (let j = -8; j <= 8; j++) {
    box(stadiumDetails, 0xe3d6bd, s * 78.3, 13.2, j * 7.9, 0.9, 26.5, 1)
    for (let y of [5, 13, 21])
      box(stadiumDetails, glass, s * 78.09, y, j * 7.9, 0.18, 4.5, 6.5)
  }
  for (let j = -5; j <= 5; j++)
    box(stadiumDetails, cream, s * 73, 30, j * 8, 0.4, 5, 0.3)
  for (let j = -6; j <= 6; j++) {
    box(stadiumDetails, 0x803f2e, j * 7.8, 9.6, s * 101, 7.75, 19.2, 3)
    box(stadiumDetails, cream, j * 7.8, 19.3, s * 101, 7.8, 0.42, 3.4)
  }
}
const scoreboard = canvas(768, 320)
scoreboard.fillStyle = '#102341'
scoreboard.fillRect(0, 0, 768, 320)
scoreboard.font = 'italic bold 155px Georgia'
scoreboard.fillStyle = '#de3545'
scoreboard.textAlign = 'center'
scoreboard.fillText('Ole Miss', 384, 200)
mesh(
  stadiumDetails,
  new T.PlaneGeometry(41, 17),
  new T.MeshStandardMaterial({ map: texture(scoreboard) }),
  0,
  25,
  -92.42,
)
consolidate(stadiumDetails)
// Additional rooflines for the compact rectangular buildings near the Circle.
for (const [k, r, n, b, f] of campus) {
  if (
    k != 'b' ||
    r.length !== 5 ||
    n === 'Ventress Hall' ||
    Math.hypot(...r[0]) > 500
  )
    continue
  const [a, b1, c] = r,
    dx = b1[0] - a[0],
    dz = b1[1] - a[1],
    w = Math.hypot(dx, dz),
    d = Math.hypot(c[0] - b1[0], c[1] - b1[1])
  if (Math.min(w, d) < 9 || Math.max(w, d) > 64) continue
  const y =
    r.slice(1).reduce((sum, [u, v]) => sum + level(u, v), 0) / 4 +
    (f || (b === 'university' ? 3 : 2)) * 3.85 +
    0.55
  const roof = group((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -Math.atan2(dz, dx))
  for (let s of [-1, 1])
    box(
      roof,
      0x534f49,
      0,
      y + d * 0.055,
      s * d * 0.25,
      w + 0.34,
      0.28,
      d * 0.52,
    ).rotation.x = s * 0.216
  consolidate(roof)
}

const views = [
  ['The Lyceum', 5, 8.25, 7.5, 51, 2.18, 12.83],
  ['Campus overview', 0, 0, 110, 225, 1130, 600],
  ['The Circle', 95, 0, 15, 243, 111, 109],
  ['The Grove', 300, 2, -30, 417, 145, 103],
  ['Student Union', 170, 8, -127, 207, 46, -64],
  ['J.D. Williams Library', -105, 6, 0, -33, 46, 35],
  ['Vaught-Hemingway Stadium', 165, 9, 390, 361, 165, 575],
  ['The Pavilion', 12, 10, 286, 64, 107, 108],
  ['Lyceum aerial', -5, 6, 4, 68, 56, -32],
  ['Walk of Champions', 219, 2.2, -114, 209, 2.4, -125],
]
const select = document.querySelector('#places'),
  heading = document.querySelector('#title')
views.forEach(([name], i) => select.add(new Option(name, i)))
let flight,
  frame,
  shadowSize = 0
function draw() {
  frame = 0
  if (flight) {
    const t = Math.min(1, (performance.now() - flight.start) / 1300),
      p = t * t * (3 - 2 * t)
    camera.position.lerpVectors(flight.a, flight.b, p)
    camera.position.y += Math.sin(Math.PI * t) * flight.lift
    controls.target.lerpVectors(flight.c, flight.d, p)
    controls.update()
    if (t === 1) flight = null
    else request()
  }
  camera.position.y = Math.max(
    camera.position.y,
    level(camera.position.x, camera.position.z) + 1.4,
  )
  const size = Math.max(62, controls.getDistance() * 0.95)
  if (
    !shadowSize ||
    sun.target.position.distanceTo(controls.target) > size * 0.24 ||
    Math.abs(size - shadowSize) > size * 0.32
  ) {
    shadowSize = size
    sun.target.position.copy(controls.target)
    sun.position.copy(controls.target).add(new T.Vector3(515, 425, -390))
    const c = sun.shadow.camera
    Object.assign(c, {
      left: -size,
      right: size,
      top: size,
      bottom: -size,
      near: 0.5,
      far: 2800,
    })
    c.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
  }
  forestLOD()
  specimens.visible = camera.position.length() < 410
  smallPlants.visible = camera.position.length() < 160
  const groveDistance = Math.hypot(
    camera.position.x - 219,
    camera.position.z + 114,
    camera.position.y,
  )
  undergrowth.visible = groveDistance < 105
  groveWood.visible = groveDistance < 1300
  windTime.value = motion.matches ? 0 : performance.now() * 0.001
  renderer.render(scene, camera)
  if (!motion.matches && !document.hidden && controls.getDistance() < 360)
    request()
}
function request() {
  if (!frame) frame = requestAnimationFrame(draw)
}
function visit(i, instant = false) {
  const [name, x, y, z, u, v, w] = views[i],
    b = new T.Vector3(u, v, w),
    d = new T.Vector3(x, y, z)
  b.y += level(x, z)
  d.y += level(x, z)
  select.value = i
  heading.textContent = name
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    flight = null
    camera.position.copy(b)
    controls.target.copy(d)
    controls.update()
  } else
    flight = {
      a: camera.position.clone(),
      b,
      c: controls.target.clone(),
      d,
      start: performance.now(),
      lift: controls.target.distanceTo(d) * 0.33,
    }
  request()
}
controls.addEventListener('change', request)
controls.addEventListener('start', () => (flight = null))
select.onchange = () => visit(+select.value)
document.querySelector('#home').onclick = () => visit(0)
for (const [id, k] of [
  ['plus', 0.7],
  ['minus', 1.4],
])
  document.getElementById(id).onclick = () => {
    flight = null
    camera.position.sub(controls.target).multiplyScalar(k).add(controls.target)
    controls.update()
  }
if (matchMedia('(pointer: coarse)').matches)
  document.querySelector('#hint').textContent =
    'Drag to orbit · Pinch to zoom · Two fingers to pan'
function resize() {
  camera.zoom = Math.min(1, (innerWidth / innerHeight) * 1.04)
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  request()
}
motion.addEventListener('change', request)
document.addEventListener('visibilitychange', request)
window.onresize = resize
resize()
visit(0, true)
document.querySelector('#loading').remove()
Promise.all(pending)
  .then(() => {
    request()
    document.body.dataset.ready = 'ok'
  })
  .catch((error) => {
    console.error('Incomplete material set', error)
    document.querySelector('#hint').textContent =
      'Some materials did not load. Check materials.js and reload.'
  })
