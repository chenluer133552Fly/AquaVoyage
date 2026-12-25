import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { swell } from '../../game/motion'
import { boat } from '../../game/simulation'
import { distance, type Sight } from '../../game/sights'
import { Mason, cream } from './stonework'

// The traditional Lario batèll has three bent wooden hoops, raised ends
// and seats along the sides. The canvas only covers part of the frame.
function lucia(paint: string, canvas: boolean) {
  const m = new Mason()
  const timber = '#703622'
  const sections = 24
  const station = (i: number, side: number, h: number): [number, number, number] => {
    const t = (i * 2) / sections - 1
    return [
      t * (3.61 + h * 0.46),
      -0.37 + h * (1.04 + 0.51 * t ** 4),
      side * (0.04 + 1.12 * (1 - t ** 4)) * (0.46 + 0.54 * h),
    ]
  }
  const panels: number[] = []
  for (let j = 0; j < sections; j++) {
    for (const side of [-1, 1]) {
      const a = station(j, side, 0),
        b = station(j + 1, side, 0),
        c = station(j + 1, side, 1),
        d = station(j, side, 1)
      panels.push(...a, ...b, ...c, ...c, ...d, ...a)
      m.beam(cream, station(j, side, 0.77), station(j + 1, side, 0.77), 0.074)
      m.beam(timber, d, c, 0.13)
    }
  }
  const skin = new T.BufferGeometry()
  skin.setAttribute('position', new T.Float32BufferAttribute(panels, 3))
  m.mesh(skin, paint, 0, 0, 0)
  skin.dispose()
  m.box(timber, 0, 0.07, 0, 6, 0.16, 1.63)
  for (const b of [-1, 1]) {
    m.box('#c38952', 0, 0.47, b * 0.73, 5.27, 0.1, 0.35)
    m.beam(timber, [3.7 * b, 0, 0], [4.16 * b, 1.3, 0], 0.16)
  }
  for (const x of [-1.91, 0, 1.91]) {
    const rib = (i: number): [number, number, number] => [
      x,
      0.68 + 1.67 * Math.sin((i * Math.PI) / 16),
      1.04 * Math.cos((i * Math.PI) / 16),
    ]
    for (let n = 0; n < 16; n++) m.beam(timber, rib(n), rib(n + 1), 0.097)
  }
  m.beam(timber, [-2, 2.35, 0], [2, 2.35, 0], 0.083)
  if (canvas) {
    const hood = new T.CylinderGeometry(1, 1, 1, 18, 1, true, 0, Math.PI)
    m.mesh(hood, cream, -0.95, 0.71, 0, 1.075, 1.97, 1.71, 0, 0, Math.PI / 2)
    hood.dispose()
  }
  return m.finish()
}

const berths = [
  [-33, 17.7, 0.47, '#186d81', true],
  [-21, 13, -0.25, '#ad442d', false],
  [-9, 16.5, 0.57, '#23674f', true],
  [7, 12, -0.58, '#993123', false],
  [38, 18, 0.1, '#184f73', true],
] as const

export function FishingBoats({ site }: { site: Sight }) {
  const dock = useRef<T.Group>(null!)
  const fleet = useMemo(() => berths.map(([, , , paint, canvas]) => lucia(paint, canvas)), [])
  useEffect(() => () => fleet.forEach((g) => g.dispose()), [fleet])
  useFrame(() => {
    const group = dock.current
    group.visible = distance(site, boat) < 390
    if (!group.visible) return
    const t = swell.time
    group.children.forEach((hull, i) => {
      hull.position.y = 0.053 * Math.sin(t * 1.45 + 2.5 * i)
      hull.rotation.set(
        0.041 * Math.cos(t * 1.62 + i),
        berths[i][2] + 0.036 * Math.cos(0.58 * t + i),
        0.018 * Math.sin(t * 1.51 + i),
        'YXZ',
      )
    })
  }, -3)
  return (
    <group ref={dock}>
      {berths.map(([x, z], i) => (
        <mesh key={x} position={[x, 0, z]} geometry={fleet[i]} receiveShadow>
          <meshLambertMaterial vertexColors side={T.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
