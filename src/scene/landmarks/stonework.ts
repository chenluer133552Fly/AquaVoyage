import * as T from 'three'
import { random } from '../../game/world'

// Static architecture is baked into one vertex-coloured mesh per landmark.
// Dimensions and coordinates are local metres. Y starts at lake level.
const cube = new T.BoxGeometry()
const sphere = new T.IcosahedronGeometry(0.5, 1)
const stone = new T.IcosahedronGeometry(0.5, 0)
const column = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const hip = cube.clone()
const top = hip.getAttribute('position')
for (let i = 0; i < top.count; i++)
  if (top.getY(i) > 0) top.setXYZ(i, top.getX(i) * 0.56, 0.5, top.getZ(i) * 0.01)
const roof = new T.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4)
export const cream = '#f8e3bc',
  trim = '#fff5de',
  shale = '#7b7061',
  rust = '#ad4d2c',
  pine = '#25492b',
  dark = '#302d27'
type XYZ = [number, number, number]

export class Mason {
  private detail?: Mason
  constructor(detail?: Mason) {
    this.detail = detail
  }
  private vertices: number[] = []
  private tiles: number[] = []
  private colors: number[] = []
  private transform = new T.Matrix4()
  private q = new T.Quaternion()
  private point = new T.Vector3()
  rand = random(295)
  mesh(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    if (
      this.detail &&
      g !== hip &&
      g !== roof &&
      (g === cube || g === stone || g === sphere || g === column) &&
      (Math.max(w, d, h) < 2.55 ||
        (Math.min(w, d, h) < 0.45 && Math.max(w, h, d) < 8 && c !== '#2b3c40'))
    ) {
      this.detail.mesh(g, c, x, y, z, w, h, d, ry, rx, rz)
      return
    }
    const tile =
      g === hip || g === roof
        ? 2
        : [
              shale,
              '#a59880',
              '#938373',
              '#aa9578',
              '#887b67',
              '#857567',
              '#4d544c',
              '#686353',
              '#807568',
              '#596252',
            ].includes(c)
          ? 1
          : 0
    const color = new T.Color(c)
    const positions = g.getAttribute('position')
    this.q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    this.transform.compose(new T.Vector3(x, y, z), this.q, new T.Vector3(w, h, d))
    for (let i = 0; i < (g.index?.count ?? positions.count); i++) {
      const p = this.point.fromBufferAttribute(positions, g.index ? g.index.getX(i) : i)
      const shade = g === cube || g === stone || g === sphere ? 0.92 + 0.16 * p.y : 1
      p.applyMatrix4(this.transform)
      if (this.detail) this.tiles.push(tile)
      this.vertices.push(p.x, p.y, p.z)
      this.colors.push(color.r * shade, color.g * shade, color.b * shade)
    }
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    this.mesh(cube, c, x, y, z, w, h, d, ry, rx, rz)
  }
  round(c: string, x: number, y: number, z: number, w: number, h: number, d = w) {
    this.mesh(sphere, c, x, y, z, w, h, d)
  }
  rock(c: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.mesh(stone, c, x, y, z, w, h, d, this.rand() * 6, 0.3 * this.rand(), 0.24 * this.rand())
  }
  cylinder(c: string, x: number, y: number, z: number, w: number, h: number) {
    this.mesh(column, c, x, y, z, w, h, w)
  }
  spire(c: string, x: number, y: number, z: number, w: number, h: number) {
    this.mesh(roof, c, x, y, z, w, h, w)
  }
  roof(x: number, y: number, z: number, w: number, h: number, d: number, c = rust) {
    this.box('#75412d', x, y, z, w, 0.35, d)
    this.mesh(hip, c, x, y + h * 0.5, z, w, h, d)
    this.box('#d5794a', x, y + h, z, w * 0.56, 0.2, 0.31)
  }
  beam(c: string, a: XYZ, b: XYZ, r: number) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const mid = start.clone().lerp(end, 0.5)
    const euler = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(start).normalize()),
      'YXZ',
    )
    this.box(c, mid.x, mid.y, mid.z, r, start.distanceTo(end), r, euler.y, euler.x, euler.z)
  }
  // A real opening, including the intrados. The keystones form the curved rim.
  arch(x: number, y: number, z: number, r: number, depth: number, c: string, stoneColor = cream) {
    const shape = new T.Shape()
    shape.moveTo(-r, 0)
    shape.absarc(0, 0, r, Math.PI, 0, true)
    shape.lineTo(r, r + 0.85)
    shape.lineTo(-r, r + 0.85)
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 })
    this.mesh(g, c, x, y, z - depth / 2)
    g.dispose()
    const size = Math.min(0.68, r * 0.22)
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) * Math.PI) / 17
      this.box(
        i === 8 ? trim : stoneColor,
        x + Math.cos(a) * (r + size * 0.45),
        y + Math.sin(a) * (r + size * 0.45),
        z,
        size,
        (r + size * 0.5) * 0.181,
        depth + 0.14,
        0,
        0,
        a,
      )
    }
  }
  arcade(x: number, y: number, z: number, n: number, pitch: number, h: number, c = cream) {
    const r = pitch * 0.406,
      base = h - r - 0.85
    for (let i = 0; i <= n; i++) {
      const u = x + (i - n / 2) * pitch
      this.box(c, u, y + base * 0.5, z, pitch * 0.19, base, 1.05)
      for (const b of [0.18, base - 0.15]) this.box(trim, u, y + b, z, pitch * 0.28, 0.33, 1.32)
      if (i < n) {
        this.arch(u + pitch / 2, y + base, z, r, 1, c, trim)
      }
      this.box(c, u, y + h - (r + 0.85) * 0.5, z, pitch * 0.19, r + 0.85, 1)
    }
    this.box(trim, x, y + h, z, (n + 0.25) * pitch, 0.36, 1.34)
  }
  palace(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    floors: number,
    cols: number,
    c: string,
    shutters = '#355044',
  ) {
    const h = 4.85 * floors
    this.box(c, x, y + h / 2, z, w, h, d)
    this.box('#a18c73', x, y - 0.65, z, w + 0.25, 1.5, d + 0.25)
    for (let row = 0; row < floors; row++) {
      this.box(trim, x, y + 0.33 + row * 4.85, z, w + 0.24, 0.23, d + 0.24)
      for (let i = 0; i < cols; i++) {
        const u = x + ((i + 0.5) / cols - 0.5) * w
        const v = y + 2.67 + row * 4.85
        const f = z + d * 0.5
        const door = !row && i === (cols - 1) / 2
        this.box(trim, u, v, f, 2, 3.19, 0.36)
        this.box(
          door ? '#583221' : '#2b3c40',
          u,
          v - (door ? 0.55 : 0),
          f + 0.2,
          1.56,
          door ? 3.98 : 2.72,
          0.13,
        )
        if (!door) {
          for (const side of [-1, 1]) this.box(shutters, u + side * 1.22, v, f + 0.18, 0.65, 2.86, 0.16)
          this.box('#ac9b7c', u, v, f + 0.28, 0.09, 2.76, 0.07)
          this.box('#ac9b7c', u, v + 0.42, f + 0.28, 1.6, 0.1, 0.07)
          this.box(trim, u, v - 1.55, f + 0.04, 2.3, 0.22, 0.72)
        }
      }
      for (const sign of [-1, 1])
        for (let k = -1; k <= 1; k++) {
          this.box(trim, x + sign * w * 0.5, y + row * 4.85 + 2.7, z + k * d * 0.29, 0.3, 3.02, 1.8)
          this.box(
            shutters,
            x + sign * (w * 0.5 + 0.14),
            y + row * 4.85 + 2.7,
            z + k * d * 0.29,
            0.19,
            2.68,
            1.42,
          )
        }
    }
    for (const side of [-1, 1])
      this.box(trim, x + side * (w / 2 - 0.35), y + h / 2, z + d / 2, 0.71, h, 0.39)
    this.box(trim, x, y + h - 0.31, z, w + 0.89, 0.62, d + 0.89)
    this.roof(x, y + h, z, w + 1.6, Math.min(w * 0.19, 3.6), d + 1.6)
    this.box(cream, x + w * 0.29, y + h + 2.55, z - 1, 1.18, 3.3, 1.3)
    this.box(rust, x + w * 0.29, y + h + 4.21, z - 1, 1.49, 0.38, 1.63)
  }
  terrace(x: number, y: number, z: number, w: number, d: number) {
    this.box('#a59880', x, (y - 3) * 0.5, z, w, y + 3, d)
    this.box('#d7c7a8', x, y - 0.35, z, w + 0.5, 0.71, d + 0.5)
    this.box('#789048', x, y, z, w - 0.55, 0.15, d - 0.7)
  }
  rail(x: number, y: number, z: number, w: number) {
    this.box(cream, x, y + 0.99, z, w, 0.21, 0.41)
    for (let i = 0; i <= Math.floor(w); i++) this.box(trim, x - w / 2 + i, y + 0.48, z, 0.23, 0.96, 0.24)
  }
  stairs(x: number, y: number, z: number, w: number, steps: number, rise = 0.32, run = 0.5) {
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * rise
      this.box(i % 2 ? cream : '#d6bf99', x, y + h * 0.5, z - i * run, w, h, run + 0.015)
    }
  }
  foliage: { x: number; y: number; z: number; h: number; slim: boolean }[] = []
  tree(x: number, y: number, z: number, h: number, slim = false) {
    this.cylinder('#5f4329', x, y + h * 0.28, z, h * 0.058, h * 0.56)
    this.foliage.push({ x, y, z, h, slim })
    if (!slim)
      for (let i = 0; i < 3; i++) {
        this.beam(
          '#58402f',
          [x, y + h * 0.34, z],
          [x + Math.cos(i * 2) * h * 0.17, y + h * 0.64, z + Math.sin(i * 2) * h * 0.17],
          h * 0.033,
        )
      }
  }
  flowers(x: number, y: number, z: number, w: number, c: string) {
    this.box('#2c5927', x, y + 0.48, z, w, 0.94, 1.45)
    for (let i = 0; i < w * 1.6; i++)
      this.rock(
        i % 5 ? c : '#fff1dd',
        x + (this.rand() - 0.5) * w,
        y + 0.77 + this.rand() * 0.52,
        z + this.rand() * 0.93,
        0.82,
        0.75,
        0.77,
      )
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    if (this.tiles.length) {
      const p = g.getAttribute('position'),
        n = g.getAttribute('normal'),
        uv = new Float32Array(p.count * 2)
      for (let i = 0; i < p.count; i++) {
        const wall = Math.abs(n.getY(i)) < 0.61
        uv[2 * i] = (Math.abs(n.getX(i)) > 0.71 ? p.getZ(i) : p.getX(i)) / 8
        uv[2 * i + 1] = (wall ? p.getY(i) : p.getZ(i)) / 8 + 64 + 128 * this.tiles[i]
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    return g
  }
}
