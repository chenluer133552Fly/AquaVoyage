import * as T from 'three'
import { useEffect, useMemo } from 'react'
import { Mason, cream, trim, shale } from './stonework'
import { useStoneMaterial } from './masonry'
import { Orchard } from './Nature'
import { pierSections } from '../../game/world'
import { Architecture } from '../Architecture'

const timber = '#775037'
function bollard(m: Mason, x: number, z: number) {
  m.cylinder('#354042', x, 0.91, z, 0.24, 0.45)
  m.cylinder('#4d5250', x, 1.14, z, 0.4, 0.09)
  m.cylinder('#354042', x, 0.79, z, 0.52, 0.09)
}
function pole(m: Mason, x: number, z: number, paint: string) {
  m.cylinder(timber, x, 0.25, z, 0.28, 2.64)
  for (let j = 0; j < 5; j++) m.cylinder(j % 2 ? trim : paint, x, 1.66 + j * 0.24, z, 0.29, 0.241)
  m.cylinder('#ab8847', x, 2.77, z, 0.34, 0.07)
  m.round('#d9aa49', x, 2.91, z, 0.22, 0.25)
}
function wharf(m: Mason) {
  for (const [l, r, b, f] of pierSections) {
    const x = (l + r) / 2,
      z = (b + f) / 2
    if (l === 4) {
      for (let i = 0; i < 128; i++) {
        m.box(
          ['#b48156', '#bb8759', '#b9794e', '#ae734c'][i % 4],
          x,
          0.67,
          b + 0.125 + i * 0.25,
          r - l,
          0.16,
          0.239,
        )
      }
      for (const u of [l + 0.14, r - 0.14]) m.box(timber, u, 0.48, z, 0.22, 0.29, f - b)
      for (let i = 0; i < 9; i++) {
        const v = f - 0.36 - 3.91 * i
        for (const u of [l + 0.3, r - 0.3]) m.cylinder('#574334', u, -0.14, v, 0.34, 1.8)
        if (i % 2 === 0) bollard(m, l + 0.41, v - 1)
        if (i % 3 === 0) pole(m, r - 0.35, v, '#145c74')
        // Hanging rubber fenders on the water-facing stringer.
        m.cylinder('#192832', l - 0.06, 0.35, v, 0.26, 0.63)
        m.beam(cream, [l - 0.06, 0.66, v], [l + 0.14, 0.8, v], 0.035)
      }
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 9; k++) {
          const v = f - 0.36 - 11.73 * j - 1.303 * k
          m.beam(
            '#dbc390',
            [r - 0.35, 2.15 - 0.35 * Math.sin((k * Math.PI) / 9), v],
            [r - 0.35, 2.15 - 0.35 * Math.sin(((k + 1) * Math.PI) / 9), v - 1.303],
            0.052,
          )
        }
      m.stairs(x, 0.75, b + 3.8, 2.56, 7, 0.17, 0.57)
    } else {
      m.box(shale, x, -0.12, z, r - l, 3.87, f - b)
      m.box('#c6b99f', x, 1.86, z, r - l + 0.22, 0.22, f - b + 0.19)
    }
  }
  for (const z of [-902, -890, -878, -866, -857]) {
    pole(m, -16.33, z, '#a93728')
    m.box('#32433b', -16.9, 3.67, z, 0.086, 3.46, 0.086)
    m.round(trim, -16.9, 5.53, z, 0.51, 0.56)
    m.spire('#254338', -16.9, 5.93, z, 0.67, 0.32)
  }
  // Open boathouse with a working waterfront facing the fairway.
  m.house(2, -40, 1.98, -889, 26, 11, 21)
  m.arcade(-40, 1.98, -874, 5, 5.1, 6.1, cream)
  m.roof(-40, 8.13, -876.5, 28, 2.17, 7)
  m.house(4, -31, 1.98, -937, 31, 19, 21)
  m.house(5, -4, 1.98, -929, 17, 11, 19)
  for (let j = 0; j < 7; j++) {
    m.tree(-23, 1.99, -899 + j * 6, 6 + m.rand() * 4, j % 3 === 0)
    m.flowers(-19.55, 2, -899 + j * 6, 3.8, '#c43c4c')
  }
  for (const x of [-81, -68, -53, 12, 16]) m.tree(x, 1.92, -913, 9 + m.rand() * 7)
  // Square harbour light, visible from both sides of the headland.
  m.box('#eee1c7', -21, 5.9, -861, 4.13, 8.13, 4.13)
  m.box('#a74030', -21, 7.9, -861, 4.15, 1.76, 4.15)
  m.box(cream, -21, 10, -861, 5, 0.33, 5)
  m.cylinder('#2c454a', -21, 11.19, -861, 3.13, 2.34)
  m.cylinder('#ffdd84', -21, 11.19, -861, 3.14, 1.52)
  m.spire('#914432', -21, 13.1, -861, 4.6, 1.84)
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8,
      b = a + Math.PI / 8
    const x = -21 + Math.cos(a) * 2.26,
      z = -861 + Math.sin(a) * 2.26
    m.cylinder('#294042', x, 10.69, z, 0.062, 1.07)
    m.beam('#233b3b', [x, 11.23, z], [-21 + Math.cos(b) * 2.26, 11.23, -861 + Math.sin(b) * 2.26], 0.089)
    if (j % 2 === 0)
      m.cylinder('#2b3735', -21 + Math.cos(a) * 1.59, 11.21, -861 + Math.sin(a) * 1.59, 0.15, 1.9)
  }
  for (const z of [-863.09, -858.91]) {
    m.box(trim, -21, 5.02, z, 1.23, 2.04, 0.21)
    m.box('#274547', -21, 5.02, z, 0.9, 1.74, 0.24)
    m.box(trim, -21, 5.12, z, 1.25, 0.072, 0.28)
    m.box(trim, -21, 5.12, z, 0.079, 1.63, 0.27)
  }
  m.box('#593826', -18.9, 3.46, -861, 0.15, 3.1, 1.68)
  m.cylinder('#273832', -21, 14.21, -861, 0.137, 1.16)
  m.round('#cb9b49', -21, 14.89, -861, 0.32, 0.42)
  for (const z of [-882, -895]) {
    // Small wooden launches, with painted gunwales and cross benches.
    for (let j = 0; j <= 32; j++) {
      const t = (j - 16) / 16,
        v = z + 3.56 * t,
        w = 2.23 * Math.sqrt(1 - t * t * 0.985)
      m.box(z === -882 ? '#184857' : '#8e432c', -13.6, 0.12, v, w, 0.58, 0.23)
      m.box('#ac7341', -13.6, 0.4, v, w - 0.08, 0.11, 0.23)
      for (const b of [-1, 1])
        m.box(trim, -13.6 + b * (w * 0.5 - 0.07), 0.56 + t * t * 0.12, v, 0.142, 0.39, 0.227)
      if (j % 8 === 4) m.box('#cea577', -13.6, 0.65, v, w, 0.13, 0.46)
    }
  }
}
const port = { x: 0, z: -895 }
export function Harbour() {
  const material = useStoneMaterial()
  const harbour = useMemo(() => {
    const details = new Mason(),
      quay = new Mason(details)
    wharf(quay)
    const frames = new T.Group()
    const large = quay.finish(),
      small = details.finish()
    const base = new T.Mesh(large, material),
      extra = new T.Mesh(small, new T.MeshLambertMaterial({ vertexColors: true }))
    base.castShadow = base.receiveShadow = true
    extra.receiveShadow = true
    frames.add(base, extra)
    return {
      frames,
      trees: quay.foliage,
      plots: quay.plots,
      dispose: () => {
        large.dispose()
        small.dispose()
        material.dispose()
        extra.material.dispose()
      },
    }
  }, [material])
  useEffect(() => harbour.dispose, [harbour])
  return (
    <group name="Porto">
      <Architecture plots={harbour.plots} site={port} />
      <primitive object={harbour.frames} />
      <Orchard trees={harbour.trees} />
    </group>
  )
}
