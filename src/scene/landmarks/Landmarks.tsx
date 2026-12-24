import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { masonry, stoneMaterial } from './masonry'
import { shoreline } from './shoreline'
import { Orchard, Cascade } from './Nature'
import { boat } from '../../game/simulation'
import { bridge, distance, sights, type Sight } from '../../game/sights'
import { Mason, cream, shale } from './stonework'
import { bellagio, varenna, vezio } from './villages'
import { carlotta, balbianello, comacina } from './gardens'

function lecco(m: Mason) {
  const { arches, span, pier, halfDepth } = bridge
  for (let j = 0; j <= arches; j++) {
    const x = (j - arches / 2) * span
    m.box(shale, x, 5.5, 0, pier, 14.3, halfDepth * 2)
    for (const b of [-1, 1]) m.cylinder('#887b67', x, 1, halfDepth * b, 4, 6)
    if (j < arches) m.arch(x + span / 2, 1.28, 0, (span - pier) / 2, halfDepth * 2, shale, '#c3ae90')
  }
  m.box('#857567', 0, 12.88, 0, arches * span + 4, 0.65, halfDepth * 2 + 0.5)
  for (const b of [-1, 1]) m.box(cream, 0, 13.6, b * halfDepth, arches * span + 4, 0.87, 0.62)
}

function nesso(m: Mason) {
  for (const b of [-1, 1]) {
    for (let i = 0; i < 38; i++) {
      const z = 11 - m.rand() * 43
      m.rock(
        ['#4d544c', '#686353', '#807568'][i % 3],
        b * (17 + m.rand() * 12),
        5,
        z,
        17,
        26 + m.rand() * 23 - z,
        19,
      )
    }
    m.terrace(b * 33, 9, 0, 18, 25)
    m.palace(b * 34, 9, 6, 13, 11, b === 1 ? 4 : 3, 3, b === 1 ? '#eec19a' : '#eea569')
    m.box(shale, b * 13, 3, 13, 6, 17.4, 4)
    m.tree(b * 21, 18, 3, 12, true)
    m.palace(b * 21, 29, -17, 15, 12, 3, 3, cream)
  }
  m.arch(0, 1, 13, 10, 4, shale)
  m.box('#bcb198', 0, 12.3, 13, 32, 0.94, 4.6)
  m.rail(0, 12.7, 15, 31)
  m.box('#48534a', 0, 13, -23, 36, 51, 8)
  for (let j = 0; j < 30; j++) {
    const x = (j % 2 ? 1 : -1) * (7 + m.rand() * 9)
    const y = m.rand() * 39
    m.rock('#596252', x, y, -15, 9, 12, 8)
    m.tree(x, y - 4, -14, 6 + m.rand() * 5)
  }
  for (let j = 0; j < 20; j++)
    m.round('#e5fafc', (m.rand() - 0.5) * 12, 0.46 + m.rand(), 6 + m.rand() * 2, 4, 2)
}
const plans: Record<string, (m: Mason) => void> = {
  bellagio,
  varenna,
  vezio,
  balbianello,
  carlotta,
  comacina,
  nesso,
  lecco,
}

function Landmark({ site, material }: { site: Sight; material: T.Material }) {
  const group = useRef<T.Group>(null!)
  const detail = useRef<T.Mesh>(null!)
  const [large, small, trees] = useMemo(() => {
    const accents = new Mason()
    const base = new Mason(accents)
    plans[site.id](base)
    shoreline(base, site)
    return [base.finish(), accents.finish(), base.foliage] as const
  }, [site])
  useEffect(
    () => () => {
      large.dispose()
      small.dispose()
    },
    [large, small],
  )
  useFrame(() => {
    const range = distance(site, boat)
    group.current.visible = range < 1850
    detail.current.visible = range < (detail.current.visible ? 425 : 395)
  }, -3)
  return (
    <group ref={group} position={[site.x, 0, site.z]} rotation-y={site.yaw}>
      <Orchard trees={trees} />
      {site.id === 'nesso' && <Cascade />}
      <mesh geometry={large} material={material} castShadow receiveShadow />
      <mesh receiveShadow ref={detail} geometry={small} onUpdate={(mesh) => mesh.layers.set(1)}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  )
}
export function Landmarks() {
  const material = useMemo(() => stoneMaterial(masonry()), [])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )
  return sights.map((site) => <Landmark key={site.id} site={site} material={material} />)
}
