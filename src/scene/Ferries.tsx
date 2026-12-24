import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { boat } from '../game/simulation'
import { lanes } from '../game/world'
import { Mason, trim, dark } from './landmarks/stonework'
import { swell } from '../game/motion'

function steamer() {
  const m = new Mason()
  for (let j = -20; j <= 20; j++) {
    const x = j * 0.55,
      b = 5.75 * Math.sqrt(1 - (j / 21) ** 4)
    m.box('#193847', x, 0.28, 0, 0.56, 1.18, b)
    m.box('#f2dfb6', x, 1, 0, 0.56, 0.42, b + 0.045)
    m.box('#288382', x, 0.82, 0, 0.56, 0.14, b + 0.067)
  }
  for (let j = 0; j < 2; j++) {
    const y = j * 2.16 + 2.2
    m.box(trim, 0, y, 0, 16 - j * 5, 2.11, 4.89)
    m.box(trim, 0, y + 1.12, 0, 18 - j * 4, 0.24, 5.71)
    for (let i = -5 + j * 2; i <= 5 - j * 2; i++)
      m.box('#294552', i * 1.4, y + 0.08, 0, 1.19, 1.31, 4.99)
    m.box('#344150', 0, y + 0.08, 0, 16.1 - j * 5, 1.31, 4.03)
  }
  m.cylinder('#bf6c32', -2, 6.49, 0, 1.73, 2.2)
  m.cylinder(dark, -2, 7.45, 0, 1.8, 0.4)
  m.box(trim, 3.4, 7.83, 0, 0.12, 5, 0.12)
  m.box('#be3a30', 2.49, 9.43, 0, 1.8, 0.95, 0.09)
  for (const b of [-1, 1]) m.rail(0, 1.22, b * 2.6, 18)
  return m.finish()
}
export function Ferries() {
  const hull = useMemo(steamer, [])
  const fleet = useRef<Group>(null!)
  useEffect(() => () => hull.dispose(), [hull])
  useFrame(() => {
    for (const [i, lane] of lanes.entries()) {
      const ship = fleet.current.children[i],
        t = boat.ferries[i]
      ship.position.set(
        lane.x + lane.rx * Math.cos(t),
        0.07 * Math.sin(swell.time + i),
        lane.z + lane.rz * Math.sin(t),
      )
      ship.rotation.y = Math.atan2(-lane.rz * Math.cos(t), -lane.rx * Math.sin(t))
      ship.rotation.x = Math.cos(swell.time) * 0.017
    }
  }, -3)
  return (
    <group ref={fleet}>
      {lanes.map(({ x }) => (
        <mesh key={x} geometry={hull}>
          <meshStandardMaterial vertexColors roughness={0.72} />
        </mesh>
      ))}
    </group>
  )
}
