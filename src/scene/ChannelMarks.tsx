import * as T from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { marks } from '../game/world'
import { swell } from '../game/motion'
import { Mason, trim } from './landmarks/stonework'

function buoy(color: string) {
  const m = new Mason()
  m.cylinder('#303942', 0, 0.05, 0, 1.18, 0.3)
  m.cylinder(color, 0, 0.25, 0, 1.06, 0.28)
  m.cylinder(trim, 0, 0.398, 0, 0.95, 0.08)
  m.cylinder(color, 0, 0.68, 0, 0.44, 0.55)
  m.cylinder(trim, 0, 0.97, 0, 0.44, 0.16)
  m.cylinder(color, 0, 1.22, 0, 0.44, 0.39)
  m.cylinder('#373c34', 0, 1.48, 0, 0.48, 0.13)
  m.cylinder('#ffdf9c', 0, 1.66, 0, 0.19, 0.24)
  m.cylinder(color, 0, 1.81, 0, 0.24, 0.087)
  return m.finish()
}
export function ChannelMarks() {
  const group = useRef<T.Group>(null!)
  const pair = useMemo(() => [buoy('#14775c'), buoy('#db4228')], [])
  useEffect(() => () => pair.forEach((g) => g.dispose()), [pair])
  useFrame(() => {
    const children = group.current.children
    for (let i = 0; i < children.length; i++) {
      const body = children[i],
        p = swell.time * 1.84 + i * 2.4
      body.position.y = Math.sin(p) * 0.062
      body.rotation.set(Math.cos(p * 0.82) * 0.06, 0, Math.sin(p) * 0.105)
    }
  }, -3)
  return (
    <group ref={group}>
      {marks.map(([x, z], i) => (
        <mesh key={i} geometry={pair[i % 2]} position={[x, 0, z]}>
          <meshStandardMaterial vertexColors roughness={0.49} />
        </mesh>
      ))}
    </group>
  )
}
