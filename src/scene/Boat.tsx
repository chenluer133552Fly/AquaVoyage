import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { chromeSky, varnish } from './finishes'

// Build curved ribbons between longitudinal sections. The local origin is
// at the waterline, between the passenger bench and the forward lounge.
const bow = -3.24,
  stern = 2.52,
  well = -1.39
const beam = (z: number) =>
  1.19 * (0.16 + 0.84 * Math.sqrt(Math.max(0, 1 - ((z + 0.04) / 3.2) ** 2))) + Math.max(0, z) * 0.056
const sheer = (z: number) => 0.71 + 0.135 * (z / 3.24) ** 2 - z * 0.009
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
type Section = (z: number) => THREE.Vector3
function ribbon(start: number, end: number, a: Section, b: Section) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= 96; i++) {
    const z = start + (end - start) * (1 - Math.cos((i * Math.PI) / 96)) * 0.5
    for (const p of [a(z), b(z)]) {
      pos.push(p.x, p.y, p.z)
      uv.push(p.x / 1.75 + 0.5, p.z / 3)
    }
    const n = i * 2
    if (i) indices.push(n - 2, n, n + 1, n + 1, n - 1, n - 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function buildBoat() {
  const root = new THREE.Group()
  const envMap = chromeSky(),
    map = varnish()
  const wood = new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.32,
    clearcoat: 0.7,
    clearcoatRoughness: 0.19,
    envMap,
    envMapIntensity: 0.44,
    side: THREE.DoubleSide,
  })
  const edge = new THREE.MeshPhysicalMaterial({
    color: '#903e1d',
    clearcoat: 0.9,
    roughness: 0.33,
    envMap,
    envMapIntensity: 0.54,
    side: THREE.DoubleSide,
  })
  const metal = new THREE.MeshStandardMaterial({
    color: '#f4f9fb',
    metalness: 0.94,
    roughness: 0.115,
    envMap,
    envMapIntensity: 1.42,
  })
  const ivory = new THREE.MeshStandardMaterial({
    color: '#fff2d9',
    roughness: 0.64,
    side: THREE.DoubleSide,
  })
  const welt = new THREE.MeshStandardMaterial({ color: '#c6a77d', roughness: 0.65 })
  const hull = new THREE.MeshStandardMaterial({
    color: '#112c39',
    roughness: 0.32,
    side: THREE.DoubleSide,
  })
  const floor = new THREE.MeshStandardMaterial({ color: '#784628', map, side: THREE.DoubleSide })
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function add(mat: THREE.Material, g: THREE.BufferGeometry) {
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat)!.push(g.index ? g.toNonIndexed() : g)
  }
  function box(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.015,
  ) {
    add(mat, new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y, z))
  }
  function tube(mat: THREE.Material, r: number, pts: THREE.Vector3[]) {
    const path = new THREE.CatmullRomCurve3(pts)
    add(mat, new THREE.TubeGeometry(path, Math.max(2, pts.length * 2), r, 10, false))
  }
  function disk(x: number, y: number, z: number, r: number, h: number) {
    add(metal, new THREE.CylinderGeometry(r, r * 1.12, h, 24).translate(x, y, z))
  }
  function cleat(x: number, y: number, z: number, k: number) {
    box(metal, x, y + 0.008, z, 0.19 * k, 0.018, 0.073, 0.009)
    for (const sign of [-1, 1]) disk(x + sign * 0.042 * k, y + 0.036, z, 0.016, 0.052)
    tube(metal, 0.016, [
      point(x - 0.132 * k, y + 0.073, z),
      point(x - 0.064 * k, y + 0.058, z),
      point(x + 0.064 * k, y + 0.058, z),
      point(x + 0.132 * k, y + 0.073, z),
    ])
  }
  for (const side of [-1, 1]) {
    const rim =
      (inset: number, h: number): Section =>
      (z) =>
        point(side * (beam(z) - inset), sheer(z) + h, z)
    add(
      hull,
      ribbon(bow, stern, rim(0, -0.04), (z) => point(side * 0.76 * beam(z), -0.21, z)),
    )
    add(ivory, ribbon(bow, stern, rim(0, -0.14), rim(0, -0.017)))
    add(edge, ribbon(bow, stern, rim(-0.004, -0.052), rim(-0.004, 0.003)))
    add(edge, ribbon(bow, stern, rim(0, 0), rim(0.168, 0)))
    add(
      ivory,
      ribbon(well, stern, rim(0.168, -0.058), (z) => point(side * (beam(z) - 0.168), 0.09, z)),
    )
    add(edge, ribbon(well, stern, rim(0.168, 0.002), rim(0.168, -0.058)))
    const path = (start: number, end: number, curve: Section) =>
      Array.from({ length: 41 }, (_, i) => curve(start + ((end - start) * i) / 40))
    tube(metal, 0.012, path(bow, stern, rim(0.005, 0)))
    tube(welt, 0.004, path(bow, stern, rim(0.155, 0.002)))
    tube(metal, 0.007, path(well, stern, rim(0.17, -0.024)))
    const bar = rim(0.068, 0.199)
    const pts = path(-3.08, 1.35, bar)
    pts.unshift(rim(0.068, 0.015)(-3.14), rim(0.068, 0.16)(-3.125))
    pts.push(rim(0.068, 0.163)(1.435), rim(0.068, 0.008)(1.46))
    tube(metal, 0.016, pts)
    for (const z of [-3.14, -2.57, -1.75, -0.68, 0.38, 1.46]) {
      const p = rim(0.068, 0.009)(z)
      disk(p.x, p.y, p.z, 0.035, 0.017)
      disk(p.x, p.y + 0.012, p.z, 0.021, 0.017)
      if (z > -3.14 && z < 1.46) tube(metal, 0.012, [p, bar(z - 0.042)])
    }
    for (const z of [-2.89, -2.22, -1.13, -0.2, 0.9])
      disk(side * (beam(z) - 0.127), sheer(z) + 0.002, z, 0.009, 0.003)
    box(ivory, side * 0.92, 0.405, 0.43, 0.18, 0.42, 3.56, 0.072)
    box(welt, side * 0.91, 0.552, 0.43, 0.178, 0.016, 3.49, 0.008)
  }
  const deck =
    (side: number): Section =>
    (z) =>
      point(side * (beam(z) - 0.166), sheer(z) + 0.001, z)
  add(wood, ribbon(bow, well, deck(-1), deck(1)))
  add(wood, ribbon(1.96, stern, deck(-1), deck(1)))
  add(
    floor,
    ribbon(
      well,
      2,
      (z) => point(-beam(z) + 0.16, 0.11, z),
      (z) => point(beam(z) - 0.16, 0.11, z),
    ),
  )
  box(edge, 0, 0.669, well, 1.92, 0.176, 0.064)
  box(edge, 0, 0.645, 1.96, 1.86, 0.21, 0.054)
  box(ivory, 0, 0.43, 1.96, 1.82, 0.42, 0.055)
  box(ivory, 0, 0.26, 2.46, 1.93, 0.95, 0.12)
  box(ivory, 0, 0.41, bow, 0.38, 0.86, 0.04)
  box(edge, 0, 0.758, stern, 1.97, 0.086, 0.085)
  for (const z of [-1.29, 1.84]) {
    box(ivory, 0, 0.545, z, 1.82, 0.391, 0.18, 0.075)
    box(welt, 0, 0.668, z, 1.801, 0.008, 0.184, 0.004)
    const dir = z < 0 ? 1 : -1
    for (let i = -5; i <= 5; i++) {
      box(ivory, i * 0.155, 0.527, z + 0.081 * dir, 0.155, 0.295, 0.088, 0.032)
    }
    box(ivory, 0, 0.333, z + 0.29 * dir, 1.85, 0.15, 0.57, 0.073)
    box(edge, 0, 0.18, z + 0.29 * dir, 1.81, 0.23, 0.53)
  }
  cleat(0, sheer(-2.87), -2.87, 1.15)
  for (const side of [-1, 1]) cleat(side * 0.69, 0.794, 2.25, 0.85)
  // Flush deck hatch and stainless locking ring.
  const hatch = (x: number, z: number) => point(x, sheer(z) + 0.004, z)
  for (const side of [-1, 1]) {
    tube(edge, 0.005, [
      hatch(0, -2.34),
      hatch(0.347 * side, -2.34),
      hatch(0.385 * side, -2.298),
      hatch(0.385 * side, -1.701),
      hatch(0.347 * side, -1.66),
      hatch(0, -1.66),
    ])
    box(metal, side * 0.26, sheer(-2.34) + 0.01, -2.34, 0.095, 0.016, 0.057, 0.006)
  }
  disk(0, sheer(-1.78) + 0.009, -1.78, 0.049, 0.017)
  add(hull, new THREE.CylinderGeometry(0.037, 0.037, 0.01, 32).translate(0, sheer(-1.78) + 0.016, -1.78))
  disk(0, sheer(-1.78) + 0.024, -1.78, 0.023, 0.01)
  for (const [mat, geos] of parts) {
    const geometry = mergeGeometries(geos)
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.layers.set(1)
    root.add(mesh)
  }
  return {
    root,
    dispose: () => {
      root.children.forEach((obj) => (obj as THREE.Mesh).geometry.dispose())
      parts.forEach((_, mat) => mat.dispose())
      envMap.dispose()
      map.dispose()
    },
  }
}

export function Boat() {
  const model = useMemo(buildBoat, [])
  useEffect(() => model.dispose, [model])
  return <primitive object={model.root} />
}
