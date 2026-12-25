// Rebuild with node models/build-lakefront.mjs. Units in each module are normalized
// to the footprint and eaves height. The roofs and ironwork project beyond it.
import { writeFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

// GLTFExporter uses the browser's FileReader to serialize its buffer.
globalThis.FileReader = class {
  async readAsDataURL(blob) {
    this.result =
      'data:application/octet-stream;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
    this.onloadend()
  }
}
const root = new T.Scene()
const plaster = new T.MeshStandardMaterial({ name: 'Limewash', vertexColors: true, roughness: 0.86 })
const iron = new T.MeshStandardMaterial({ name: 'Cornices', vertexColors: true, roughness: 0.78 })
// Coordinates measured on the original 1536 x 1024 facade sheet (pixels).
const fronts = [
  [[98, 256, 415], [0, 126, 252, 383, 523], 0.112, 0.05, 0.3],
  [[96, 256, 416], [0, 128, 261, 391, 523], 0.106, 0.043, 0.33],
  [[107, 263, 413], [0, 160, 361, 523], 0.131, 0.045, 0.19],
  [[65, 160, 256, 351, 447], [526, 678, 839, 1024], 0.087, 0.025, 0.29],
  [[78, 197, 315, 434], [526, 657, 768, 893, 1024], 0.085, 0.033, 0.31],
  [[68, 165, 262, 357, 454], [526, 687, 852, 1024], 0.085, 0.026, 0.24],
]
const clay = ['#b76c43', '#963f2b', '#c2663b', '#934432', '#b45930', '#774638']
const ivory = '#efdcb9',
  soffit = '#633f2e'
let xyz = [],
  uv = [],
  rgb = [],
  indices = []
function quad(a, b, c, d, tint, tex = [0, 0, 0, 0], light = [1, 1, 1, 1]) {
  const k = xyz.length / 3
  indices.push(k, k + 1, k + 2)
  if (c !== d) indices.push(k, k + 2, k + 3)
  const col = new T.Color(tint)
  for (const [i, v] of (c === d ? [a, b, c] : [a, b, c, d]).entries()) {
    xyz.push(...v)
    rgb.push(...col.clone().multiplyScalar(light[i]).toArray())
  }
  const [s, t, u, v] = tex
  uv.push(s, t, u, t, u, v)
  if (c !== d) uv.push(s, v)
}
function flush(name, material = iron) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.name = name
  root.add(mesh)
  xyz = []
  uv = []
  rgb = []
  indices = []
}
function cuboid(x, y, z, w, h, d, col) {
  const a = x - w / 2,
    b = x + w / 2,
    c = y - h / 2,
    e = y + h / 2,
    f = z - d / 2,
    g = z + d / 2
  const fall = [0.74, 0.74, 1, 1]
  quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], col, undefined, fall)
  quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], col, undefined, fall)
  quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], col, undefined, fall)
  quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], col, undefined, fall)
  quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], col)
  quad([a, c, f], [b, c, f], [b, c, g], [a, c, g], col)
}
// Build the reveals with actual returns, so the window recesses are visible
// from oblique sailing angles. Glass, shutters and mouldings use continuous UVs.
function walls(style, near) {
  const [centres, heights, aperture] = fronts[style]
  for (let side = 0; side < 4; side++) {
    const s = [0, 1, 0, -1][side],
      c = [1, 0, -1, 0][side]
    const at = (u, v, d) => [(u - 0.5) * c + d * s, v, d * c - (u - 0.5) * s]
    const top = heights[0],
      bottom = heights.at(-1)
    const tu = (x) => ((style % 3) * 512 + 5 + x * 502) / 1536
    const tv = (y) => (bottom - 3 - (bottom - top - 7) * y) / 1024
    function pane(x, y, r, t, d, shade) {
      quad(
        at(x, y, d),
        at(r, y, d),
        at(r, t, d),
        at(x, t, d),
        0xffffff,
        [tu(x), tv(y), tu(r), tv(t)],
        shade,
      )
    }
    if (!near || side !== 0) {
      pane(0, 0, 1, 1, 0.5, [0.75, 0.75, 0.97, 0.97])
      continue
    }
    for (let j = 1; j < heights.length; j++) {
      const y = (bottom - heights[j]) / (bottom - top),
        t = (bottom - heights[j - 1]) / (bottom - top)
      const floor = j === heights.length - 1
      const a = y + (t - y) * (floor ? 0.016 : 0.135),
        b = t - (t - y) * 0.2
      let cursor = 0
      for (const mid of centres) {
        const x = mid / 512 - aperture / 2,
          r = x + aperture
        const recess = 0.483
        pane(cursor, y, x, t, 0.5, [0.92, 0.92, 1, 1])
        pane(x, y, r, a, 0.5, [0.94, 0.94, 0.88, 0.88])
        pane(x, b, r, t, 0.5, [1, 1, 1, 1])
        pane(x, a, r, b, recess, [0.91, 0.91, 0.65, 0.65])
        for (const [u, v, p, q] of [
          [x, a, r, a],
          [r, a, r, b],
          [r, b, x, b],
          [x, b, x, a],
        ])
          quad(at(u, v, 0.5), at(p, q, 0.5), at(p, q, recess), at(u, v, recess), '#ac9678', [
            tu(u),
            tv(v),
            tu(u),
            tv(v),
          ])
        cursor = r
      }
      pane(cursor, y, 1, t, 0.5, [0.92, 0.92, 1, 1])
    }
  }
  flush((near ? 'Front' : 'Far') + style, plaster)
}
for (let style = 0; style < 6; style++) {
  walls(style, false)
  walls(style, true)
  const [centres, heights, , pitch, ridge] = fronts[style]
  const h = 1.095 + pitch,
    w = 0.546,
    d = 0.55,
    top = 1.014
  const a = [-w, top, d],
    b = [w, top, d],
    c = [w, top, -d],
    e = [-w, top, -d],
    p = [-ridge, h, 0],
    q = [ridge, h, 0]
  const color = clay[style]
  quad(a, b, q, p, color, undefined, [0.64, 0.64, 1, 1])
  quad(b, c, q, q, color)
  quad(c, e, p, q, color)
  quad(e, a, p, p, color)
  cuboid(0, 0.998, 0, 1.088, 0.033, 1.098, soffit)
  cuboid(0, 0.973, 0, 1.042, 0.023, 1.04, ivory)
  cuboid(0, h, 0, 2 * ridge + 0.02, 0.017, 0.032, '#cc754e')
  for (const x of style % 2 ? [0.32] : [-0.32, 0.22]) {
    cuboid(x, 1.125, -0.115, 0.062, 0.19, 0.075, '#deba8b')
    cuboid(x, 1.223, -0.115, 0.086, 0.022, 0.09, soffit)
    cuboid(x, 1.241, -0.115, 0.067, 0.023, 0.079, color)
  }
  // Below-grade plinth closes the uphill/downhill transition.
  cuboid(0, -0.135, 0, 1.006, 0.28, 1.006, '#867864')
  flush('Roof' + style)
  for (let i = 0; i < 31; i++) {
    const x = (i - 15) * 0.0346
    cuboid(x, 1.009, d, 0.031, 0.017, 0.028, i % 4 === 1 ? '#8a4930' : color)
    if (i % 2 === 0) cuboid(x, 0.952, 0.524, 0.018, 0.041, 0.041, ivory)
  }
  for (const [k, centre] of centres.entries()) {
    const x = centre / 512 - 0.5
    for (let j = 1; j < heights.length - 1; j++) {
      const y = (heights.at(-1) - heights[j]) / (heights.at(-1) - heights[0])
      const balcony = j === heights.length - 2 && style !== 0 && (style !== 5 || k === 2)
      const bw = style >= 3 ? 0.14 : 0.215,
        z = balcony ? 0.572 : 0.517
      cuboid(x, y + 0.018, (z + 0.5) / 2, bw, 0.013, z - 0.493, ivory)
      if (balcony) {
        cuboid(x, y + 0.091, z, bw, 0.006, 0.006, '#282722')
        for (let i = 0; i < 11; i++)
          cuboid(x + bw * (i / 10 - 0.5), y + 0.058, z, 0.0026, 0.067, 0.004, '#2b2827')
        for (const sign of [-1, 1]) {
          cuboid(x + sign * bw * 0.5, y + 0.091, 0.536, 0.004, 0.006, 0.073, '#252b26')
          cuboid(x + sign * bw * 0.33, y + 0.005, 0.525, 0.018, 0.025, 0.055, ivory)
        }
      }
    }
  }
  if (style >= 3)
    for (const sign of [-1, 1]) {
      cuboid(sign * 0.487, 0.486, 0.506, 0.032, 0.97, 0.024, '#eedbbb')
      for (const y of [0.06, 0.92]) cuboid(sign * 0.487, y, 0.51, 0.044, 0.035, 0.042, ivory)
    }
  flush('Trim' + style)
}
const doc = await new GLTFExporter().parseAsync(root, { binary: false })
const bin = Buffer.from(doc.buffers[0].uri.split(',')[1], 'base64')
delete doc.buffers[0].uri
doc.images = [{ uri: 'facciate.jpg' }]
doc.textures = [{ source: 0 }]
doc.materials.find((m) => m.name === 'Limewash').pbrMetallicRoughness.baseColorTexture = { index: 0 }
doc.asset.generator = 'AquaVoyage / Lake Como waterfront kit'
const json = Buffer.from(JSON.stringify(doc))
const meta = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32)
json.copy(meta)
const u32 = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(n)
  return b
}
const length = 28 + meta.length + bin.length
const out = Buffer.concat([
  Buffer.from('glTF'),
  u32(2),
  u32(length),
  u32(meta.length),
  Buffer.from('JSON'),
  meta,
  u32(bin.length),
  u32(0x004e4942),
  bin,
])
await writeFile(new URL('../public/como/lakefront.glb', import.meta.url), out)
console.log(doc.meshes.length, 'meshes,', length, 'bytes')
