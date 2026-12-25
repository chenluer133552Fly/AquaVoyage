import * as T from 'three'
import { portEdge } from './villages'
import { Mason, trim, cream, dark } from './stonework'
import { quays, type Sight } from '../../game/sights'

const parasol = new T.ConeGeometry(0.5, 1, 12)
const shirts = ['#d15435', '#21697a', '#f6ebdb', '#438799', '#ecb348', '#832e52']

function visitor(m: Mason, x: number, y: number, z: number, i: number) {
  const skin = i % 3 ? '#d89866' : '#a86849'
  for (const b of [-1, 1]) {
    m.beam('#3f4950', [x + 0.09 * b, y + 0.85, z], [x + 0.16 * b, y + 0.05, z + 0.11 * b], 0.14)
    m.beam(skin, [x + 0.25 * b, y + 1.29, z], [x + 0.34 * b, y + 0.86, z + 0.15], 0.113)
  }
  m.round(shirts[i % 6], x, y + 1.1, z, 0.55, 0.84, 0.39)
  m.round(skin, x, y + 1.65, z, 0.31, 0.39)
  m.round(i % 2 ? dark : '#775137', x, y + 1.76, z - 0.032, 0.34, 0.26)
  if (i % 3 === 0) m.cylinder(cream, x, y + 1.8, z, 0.63, 0.087)
}
function cafe(m: Mason, x: number, z: number, color: string) {
  for (let i = -6; i <= 6; i++) {
    m.box(i % 2 ? trim : color, x + i * 0.71, 3.87 + 2.5, z, 0.719, 0.127, 3.24, 0, 0.34)
    m.box(i % 2 ? trim : color, x + i * 0.71, 5.62, z + 1.51, 0.72, 0.48, 0.09)
  }
  for (const offset of [-2.55, 2.55]) {
    const u = x + offset
    m.cylinder(dark, u, 4, 10, 0.074, 3)
    m.mesh(parasol, color, u, 5.57, 10, 4.39, 0.95, 4.39)
    m.cylinder(trim, u, 5.09, 10, 4.32, 0.087)
    m.cylinder(cream, u, 3.38, 10, 1.51, 0.12)
    for (const side of [-1, 1]) {
      m.box('#86593d', u + side, 2.88, 10, 0.49, 0.73, 0.55)
      m.box('#855031', u + side * 1.26, 3.37, 10, 0.09, 0.71, 0.62)
    }
  }
}

function jetty(m: Mason, x: number, z: number) {
  const wood = '#ac764e'
  m.box('#724731', x, 0.79, z + 7.4, 4, 0.65, 15)
  for (let j = 0; j < 33; j++) m.box(j % 4 ? wood : '#b9804a', x, 1.15, z + j * 0.46, 4.33, 0.15, 0.438)
  m.stairs(x, 1.12, z + 3, 3.8, 5, 0.28, 0.55)
  for (const b of [-1, 1])
    for (let i = 1; i < 5; i++) {
      const u = x + b * 2.23,
        v = z + i * 3.2
      m.cylinder('#684736', u, 0.62, v, 0.44, 3)
      m.cylinder(cream, u, 2.11, v, 0.51, 0.24)
    }
  m.box('#855833', x, 0.58, z + 15, 14, 0.84, 3.6)
  for (let i = -3; i <= 3; i++) m.box(wood, x, 1, z + 15 + i * 0.5, 14, 0.14, 0.46)
  // A pair of traditional clinker-built rowing boats tied alongside.
  for (const b of [-1, 1]) {
    const u = x + 4.57 * b
    for (let i = 0; i < 18; i++) {
      const t = i / 8.5 - 1,
        w = 2.26 * Math.sqrt(1 - t * t * 0.99),
        v = z + 9 + t * 3.62
      m.box(b > 0 ? '#176176' : '#943e28', u, 0.08, v, w, 0.69, 0.44)
      m.box('#916041', u, 0.43, v, w - 0.12, 0.076, 0.45)
      for (const sign of [-1, 1])
        m.box(cream, u + w * 0.45 * sign, 0.61 + t * t * 0.23, v, 0.13, 0.46, 0.47)
      if (i % 4 === 2) m.box('#db965b', u, 0.64, v, w, 0.13, 0.51)
    }
  }
  visitor(m, x + 0.61, 1.18, z + 10, 3)
}

export function shoreline(m: Mason, site: Sight) {
  const quay = quays[site.id]
  if (!quay) return
  const [halfWidth, front, , dock] = quay
  const town = site.id === 'bellagio' || site.id === 'varenna'
  const hotel = site.id === 'bellagio'
  if (dock !== undefined) {
    jetty(m, dock, site.id === 'varenna' ? portEdge(dock) : front)
    if (site.id === 'balbianello') {
      m.stairs(dock, 2.5, front + 0.2, 3.8, 3, 0.22, 0.83)
      m.box('#926a4b', dock, 1.43, front - 1.35, 4, 2.12, 3)
    }
  }
  if (town) {
    if (!hotel) {
      for (let j = 0; j < 18; j++) {
        const x = -47 + j * 5.3,
          z = portEdge(x)
        visitor(m, x, 2.27 + 0.00124 * x * x, z - 1 - m.rand(), j)
        if (j % 4 === 0) m.cylinder('#594131', x, 1.3, z + 0.2, 0.31, 4.4)
      }
      for (const x of [-11, 7, 15]) {
        const z = portEdge(x) - 2,
          y = 2.27 + 0.00124 * x * x
        m.cylinder(dark, x, y + 1.65, z, 0.09, 3.3)
        m.mesh(parasol, x === 7 ? '#97392c' : '#e0bea0', x, y + 3.27, z, 4.9, 0.89, 4.9)
        m.cylinder(cream, x, y + 0.85, z, 1.63, 0.18)
      }
      return
    }
    const edge = 15
    m.box('#d8b987', 0, 2.56, edge - 2.67, halfWidth * 2, 0.12, 5.44)
    for (let i = 0; i < 14; i++) {
      const x = -50 + i * 7.65
      m.cylinder('#574235', x, 1.21, edge + 0.36, 0.46, 3.8)
      if (i % 3 === 0) {
        m.cylinder('#34423c', x, 4.79, edge - 0.37, 0.18, 4.71)
        m.cylinder(dark, x, 2.97, edge - 0.37, 0.4, 0.88)
        m.round('#fff2c2', x, 7.52, edge - 0.37, 0.83, 1.19)
        m.spire(dark, x, 8.25, edge - 0.37, 1, 0.46)
      }
      visitor(m, x + m.rand() * 3, 2.62, edge - m.rand() * 1.6, i)
      if (i % 3 === 1) visitor(m, x + 1.4, 2.62, edge - 1.54, i + 2)
    }
    for (let i = 0; i < 4; i++) cafe(m, 10 + 12.25 * i, 6.75, i % 2 ? '#256758' : '#bc4236')
    for (const x of [-46, -34, -22, -10]) m.flowers(x, 2.62, 13.78, 7, '#de4257')

    // Border the exposed sides of the stepped streets with mixed cypress and laurel.
    for (const side of [-1, 1])
      for (let j = 0; j < 23; j++) {
        const x = side * (j < 11 ? 54 : 43) + m.rand() * side * 3
        const z = 9 - j * 2.77
        m.rock(j % 3 ? '#636352' : '#807568', x + side * 1.6, 0.28, z, 12, 4.2, 7)
        m.tree(x, 0.5, z, 12 + j * 0.57 + m.rand() * 5, j % 3 === 0)
        m.tree(x + side * 4, 0.1, z, 6 + j * 0.29 + m.rand() * 6)
      }
  } else if (site.id === 'balbianello' || site.id === 'carlotta') {
    const len = site.id === 'balbianello' ? 27 : 49
    for (let i = 0; i < 9; i++) {
      const x = (i / 4 - 1) * (len - 2)
      visitor(m, x, 3.2, front - 1 - m.rand() * 2, i)
      if (Math.abs(x) > 6) m.flowers(x, 3.17, front - 1.2, 3.5, '#ad284d')
    }
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1
      m.tree((len + 1 + m.rand() * 4) * s, 1.44, 5 - i * 1.93, 5 + m.rand() * 11, i % 5 === 0)
    }
  }
}
