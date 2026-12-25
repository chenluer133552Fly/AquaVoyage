import { hamlets } from './hamlets'
import { reserved } from '../game/sights'
import { useFrame } from '@react-three/fiber'
import { boat } from '../game/simulation'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { random, shores, groundPoint } from '../game/world'

function canopy(cypress: boolean) {
  const rand = random(cypress ? 45 : 320)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#72563b'
  ctx.fillRect(124, 102, 9, 154)
  const leaf = (x: number, y: number, r: number, value: number) => {
    ctx.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, r * (cypress ? 0.55 : 1), r, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 200; i++) {
    const a = rand() * Math.PI * 2,
      r = Math.sqrt(rand())
    const x = 128 + Math.cos(a) * r * (cypress ? 43 : 96)
    const y = 112 + Math.sin(a) * r * 88
    const w = 9 + rand() * 14
    const b = 78 + rand() * 55 + 0.39 * (150 - y) + 0.18 * (x - 128)
    leaf(x, y, w, b)
    for (let j = 0; j < 190; j++) {
      const u = rand() * 6.283,
        f = rand() * w * 1.37
      leaf(
        x + Math.cos(u) * f * (cypress ? 0.51 : 1),
        y + Math.sin(u) * f,
        1.1 + rand() * 2.55,
        b + rand() * 64 - Math.sin(u) * 40,
      )
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

export const leafMaps = [canopy(false), canopy(true)]

function groves() {
  const rand = random(6782)
  const root = new THREE.Group()
  const matrix = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0)
  const scale = new THREE.Vector3(),
    p = new THREE.Vector3()
  const textures = leafMaps
  const clusters: { tree: THREE.InstancedMesh; radius: number; x: number; z: number }[] = []
  const materials = textures.map(
    (map) => new THREE.MeshBasicMaterial({ map, alphaTest: 0.43, side: THREE.DoubleSide }),
  )
  const plane = new THREE.PlaneGeometry().translate(0, 0.5, 0)
  for (const s of shores) {
    const near = s === shores[0] || s === shores[1]
    const count = near ? 1320 : s.h < 30 ? 240 : s.h > 145 ? 2170 : 920
    const trees = materials.map((mat) => new THREE.InstancedMesh(plane, mat, count * 2))
    trees.forEach((t) => {
      t.count = 0
    })
    for (let i = 0; i < count; i++) {
      const garden = near && i >= 1000
      const a = rand() * Math.PI * 2,
        r = garden ? 0.979 + rand() * 0.017 : Math.sqrt(rand()) * 0.98
      const { x, y, z } = groundPoint(s, a, r)
      if (reserved(x, z, -4)) continue
      if (r > 0.55 && hamlets.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.w * 0.65 + 1.5) ** 2))
        continue
      const cypress = near ? (r > 0.74 ? rand() < 0.4 : rand() < 0.075) : r > 0.86 && rand() < 0.21
      const height = garden
        ? (2 + rand() * 4.5) * (cypress ? 1.88 : 1)
        : (3 + rand() ** 1.6 * 9) * (near ? 1 : 1.56) * (cypress ? 1.52 : 1)
      if (!garden && r > 0.81 && near && !cypress && rand() < 0.68) continue
      const color = new THREE.Color(cypress ? '#23472b' : '#7ca54a').lerp(
        new THREE.Color('#153b2a'),
        rand() * 0.77,
      )
      color.multiplyScalar(0.8 + rand() * 0.66)
      p.set(x, y - Math.min(height * 0.12, 0.65), z)
      scale.set(height * (cypress ? 0.42 : 1.09), height, 1)
      const tree = trees[Number(cypress)]
      for (let j = 0; j < 2; j++) {
        q.setFromAxisAngle(up, a + j * Math.PI * 0.5)
        matrix.compose(p, q, scale)
        tree.setMatrixAt(tree.count, matrix)
        tree.setColorAt(tree.count++, color)
      }
    }
    trees.forEach((t) => {
      if (t.count) {
        clusters.push({ tree: t, radius: Math.max(s.rx, s.rz), x: s.x, z: s.z })
        root.add(t)
      }
    })
  }
  return {
    root,
    clusters,
    dispose: () => {
      root.children.forEach((t) => (t as THREE.InstancedMesh).dispose())
      plane.dispose()
      textures.forEach((t) => t.dispose())
      materials.forEach((m) => m.dispose())
    },
  }
}
export function Vegetation() {
  const trees = useMemo(groves, [])
  useFrame(() => {
    for (const { tree, radius, x, z } of trees.clusters) {
      const range = Math.hypot(boat.x - x, boat.z - z) - radius
      // Keep only near groves in the mirror. Fog hides distant undergrowth.
      tree.layers.set(range < 260 ? 0 : 1)
      tree.visible = range < 2200
    }
  }, -3)
  useEffect(() => trees.dispose, [trees])
  return <primitive object={trees.root} />
}
