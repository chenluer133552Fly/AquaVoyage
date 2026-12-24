import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { moorings } from '../game/world'
import { swell } from '../game/motion'

function sailboat() {
  const root = new THREE.Group()
  const paint = new THREE.MeshLambertMaterial({ color: '#faf7e7', side: THREE.DoubleSide })
  const navy = new THREE.MeshLambertMaterial({ color: '#18354e' })
  const brass = new THREE.MeshLambertMaterial({ color: '#aa957c' })
  const hull = new THREE.SphereGeometry(1, 20, 10)
  const coords = hull.getAttribute('position')
  for (let i = 0; i < coords.count; i++) {
    coords.setY(i, Math.min(0.52, coords.getY(i)) + 0.12 * coords.getX(i) ** 2)
  }
  function part(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(x, y, z)
    root.add(mesh)
  }
  part(hull.scale(5, 0.85, 1.52), paint, 0, 0.32, 0)
  part(hull.clone().scale(1.009, 0.3, 1.012), navy, 0, 0.25, 0)
  part(new THREE.BoxGeometry(3.3, 0.8, 1.67), paint, 0.38, 1, 0)
  part(new THREE.BoxGeometry(2.73, 0.3, 1.71), navy, 0.44, 1.14, 0)
  part(new THREE.CylinderGeometry(0.036, 0.074, 12, 6), brass, -0.5, 6.65, 0)
  part(new THREE.BoxGeometry(4.56, 0.1, 0.12), brass, 1.66, 1.95, 0)
  for (const side of [-1, 1]) {
    const g = new THREE.PlaneGeometry(1, 1, 14, 10)
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 0.5,
        y = pos.getY(i) + 0.5
      const l = 1 - y
      pos.setXYZ(
        i,
        -0.5 + side * (0.08 + l * (0.15 + x * 4.04)),
        1.95 + y * (side < 0 ? 9 : 10.45) + x * l * 0.3,
        Math.sin(x * 3.14) * l * 0.72,
      )
    }
    g.computeVertexNormals()
    part(g, paint, 0, 0, 0)
  }
  return {
    root,
    dispose: () => {
      root.children.forEach((m) => (m as THREE.Mesh).geometry.dispose())
      paint.dispose()
      navy.dispose()
      brass.dispose()
    },
  }
}

export function Sailboats() {
  const group = useRef<THREE.Group>(null!)
  const model = useMemo(sailboat, [])
  const fleet = useMemo(() => moorings.map(() => model.root.clone()), [model])
  useEffect(() => model.dispose, [model])
  useFrame(() => {
    for (let i = 0; i < fleet.length; i++) {
      const m = group.current.children[i],
        t = swell.time * 1.31 + i
      m.position.y = 0.073 * Math.sin(t)
      m.rotation.z = 0.025 * Math.sin(t * 0.83)
      m.rotation.x = 0.048 * Math.cos(t * 0.74)
    }
  }, -3)
  return (
    <group ref={group}>
      {moorings.map((m, i) => (
        <primitive
          key={i}
          object={fleet[i]}
          position={[m.x, 0, m.z]}
          rotation={[0, m.yaw, 0]}
          scale={m.size}
        />
      ))}
    </group>
  )
}
