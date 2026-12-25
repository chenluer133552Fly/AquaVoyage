import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { useStoneMaterial } from './masonry'
import { shoreline } from './shoreline'
import { Orchard, Cascade } from './Nature'
import { FishingBoats } from './FishingBoats'
import { Architecture } from '../Architecture'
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
    for (const b of [-1, 1]) {
      const z = b * (halfDepth - 0.28)
      m.box('#aa9578', x, 13.9, z, 1.13, 1.56, 1.13)
      m.box(cream, x, 14.7, z, 1.38, 0.23, 1.38)
      if (j % 2 === 1) {
        m.cylinder('#3c4039', x, 16.1, z, 0.15, 2.89)
        m.round('#ffefc4', x, 17.63, z, 0.74, 0.98)
        m.spire('#384241', x, 18.23, z, 0.97, 0.49)
      }
    }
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
        b * (15 + m.rand() * 7),
        5,
        z,
        11,
        21 + m.rand() * 20 - z,
        13,
      )
    }
    m.terrace(b * 33, 9, 0, 18, 25)
    m.house(b === 1 ? 2 : 0, b * 34, 9, 6, 13, b === 1 ? 19 : 16, 11, -b * 0.21)
    m.box(shale, b * 13, 3, 13, 6, 17.4, 4)
    const shelf = b === 1 ? 31 : 27
    m.terrace(b * 24, shelf, -17, 16, 14)
    m.house(b === 1 ? 5 : 1, b * 24, shelf, -17, 15, b === 1 ? 16 : 12, 12, b * 0.23)
    m.flowers(b * 34, 9, 12.2, 4, b === 1 ? '#b62646' : '#db574a')
    for (let k = 0; k < 8; k++) {
      const x = b * (41.4 + Math.sin(k * 4) * 2.2)
      const h = 7 + k * 1.7
      m.rock('#807568', x, h * 0.29, 8 - k * 4, 7, h * 1.58, 7)
      m.tree(x, h * 0.7, 8 - k * 4, 7 + m.rand() * 7, k % 3 === 0)
    }
    for (let j = 0; j < 11; j++) {
      const x = b * (16 + m.rand() * 4),
        y = 13 + j + 1.7 * b,
        z = 10 - j * 1.7
      m.rock('#686353', x, y - 4, z, 5.8, 10, 7)
      m.tree(x, y - 0.7, z, 5 + m.rand() * 7, j % 4 === 0)
    }
    // Retaining buttresses and stone landings meet the ravine at lake level.
    for (let j = 0; j < 9; j++) {
      const x = b * (41 - 1.75 * j)
      if (Math.abs(x - b * 35) > 4.3) {
        m.rock('#807568', x, 1.2, 12 + 1.6 * Math.sin(j), 5.7, 3.2 + m.rand() * 3, 4.9)
        if (j % 3 === 0) m.tree(x, 2.4, 12, 5.4 + m.rand() * 5, true)
      }
    }
    if (b === -1) {
      m.stairs(-35, 0, 18.1, 4.7, 30, 0.301, 0.21)
      m.rail(-27, 9, 12.5, 7.7)
    } else {
      m.arch(34.7, 0.49, 14, 3.4, 3.1, shale)
      m.box('#282f2b', 34.7, 2.3, 12.64, 6.9, 4.7, 0.2)
      m.box(shale, 34.7, 6.81, 14, 7.1, 4.15, 3.1)
      m.box(cream, 34.7, 8.98, 14, 7.6, 0.34, 3.55)
      m.rail(34.7, 9.1, 15.57, 7.2)
      for (const x of [30, 39]) {
        m.box(shale, x, 3, 14, 2.74, 11.8, 3.1)
        m.cylinder('#694330', x, 0.2, 17, 0.38, 3.81)
      }
    }
    for (let k = 0; k < 17; k++) {
      const x = b * (6.1 + m.rand() * 5.3),
        h = k * 2.36
      m.rock('#4d544c', x, h, 4 - h * 0.55, 5.6, 7, 8)
      if (k % 3 === 0) m.rock('#384423', x, h + 2, 6 - h * 0.55, 4.7, 1.7, 4.1)
    }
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
  for (let j = 0; j < 14; j++) {
    const x = (m.rand() - 0.5) * 10
    m.rock('#4d544c', x, 23 + m.rand() * 2, -10, 5, 4, 5)
    m.rock('#596252', x, 39 + m.rand() * 3, -21, 6, 4, 6)
  }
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
  const [large, small, trees, plots] = useMemo(() => {
    const accents = new Mason()
    const base = new Mason(accents)
    plans[site.id](base)
    shoreline(base, site)
    return [base.finish(), accents.finish(), base.foliage, base.plots] as const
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
      {!!plots.length && <Architecture plots={plots} site={site} />}
      {site.id === 'nesso' && <Cascade />}
      {site.id === 'varenna' && <FishingBoats site={site} />}
      <mesh geometry={large} material={material} castShadow receiveShadow />
      <mesh receiveShadow ref={detail} geometry={small} onUpdate={(mesh) => mesh.layers.set(1)}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  )
}
export function Landmarks() {
  const material = useStoneMaterial()
  useEffect(
    () => () => {
      material.dispose()
    },
    [material],
  )
  return sights.map((site) => <Landmark key={site.id} site={site} material={material} />)
}
