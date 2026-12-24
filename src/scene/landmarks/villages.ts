import { Mason, cream, trim, shale, rust, dark } from './stonework'

const plaster = ['#e9ac5e', '#ffdfae', '#cf6950', '#ed9871', '#fff0d1', '#ebb27a', '#be7356', '#fbd076']
export function campanile(m: Mason, x: number, y: number, z: number, w: number, h: number, cap = rust) {
  m.box('#e3bd85', x, y + h / 2, z, w, h, w)
  for (const side of [-1, 1]) {
    for (const b of [-1, 1])
      m.box(cream, x + side * (w / 2 - 0.25), y + h / 2, z + b * (w / 2 - 0.25), 0.6, h, 0.6)
    for (const j of [-1, 1]) {
      const u = w * 0.175 * j,
        v = w * 0.501 * side
      for (const cross of [true, false]) {
        const a = x + (cross ? u : v),
          b = z + (cross ? v : u)
        m.box(dark, a, y + h - 2.52, b, cross ? w * 0.24 : 0.08, 2.55, cross ? 0.08 : w * 0.24)
        m.round(dark, a, y + h - 1.26, b, cross ? w * 0.235 : 0.12, w * 0.235, cross ? 0.12 : w * 0.235)
      }
    }
  }
  for (const offset of [0, -4.5, -5.15]) m.box(trim, x, y + h + offset, z, w + 0.72, 0.38, w + 0.72)
  m.spire(cap, x, y + h + w * 0.52, z, w + 0.3, w * 1.04)
  m.box(dark, x, y + h + w + 1, z, 0.14, 2.6, 0.14)
  m.box(dark, x, y + h + w + 1.5, z, 1.35, 0.13, 0.13)
}

function balcony(m: Mason, x: number, y: number, z: number, w: number) {
  m.box(cream, x, y, z + 0.65, w, 0.28, 1.7)
  for (const h of [0.26, 1.21]) m.box('#303731', x, y + h, z + 1.45, w, 0.08, 0.09)
  for (let j = 0; j <= w * 3; j++)
    m.box('#263c37', x - w * 0.5 + j / 3, y + 0.72, z + 1.45, 0.056, 1.01, 0.06)
  for (const side of [-1, 1]) m.box(dark, x + (side * w) / 2, y + 1.21, z + 0.74, 0.09, 0.09, 1.44)
}

function hill(m: Mason, port: boolean) {
  for (let level = 0; level < 3; level++) {
    const n = level === 0 ? 8 : 6
    for (let j = 0; j < n; j++) {
      const sign = j >= n / 2 ? 1 : -1
      const k = Math.abs(j - (n - 1) / 2)
      const w = 12.4 - level * 0.3,
        x = sign * (k * 12.7 + 3)
      const y = [8, 15, 22][level] + m.rand() * 2.2
      const z = -15 - 16 * level + m.rand() * 1.45
      if (level === 2 && (port ? j === 5 : j === 1)) continue
      m.terrace(x, y, z, 12.9, 15.7)
      m.palace(
        x,
        y,
        z,
        w - 0.32,
        10 + m.rand() * 2,
        2 + Number(m.rand() > 0.55),
        3,
        plaster[(j + level * 3 + (port ? 2 : 0)) % 8],
      )
      if (m.rand() > 0.54) m.tree(x + 5.5, y, z + 6, 7, true)
    }
  }
  m.stairs(0, 2.5, 7, 5.4, 96, 0.241, 0.53)
}

export function bellagio(m: Mason) {
  m.terrace(0, 2.48, -6, 110, 42)
  hill(m, false)
  campanile(m, -21, 20, -46, 7.4, 29, '#693b2b')
  m.palace(-28, 2.5, -0.5, 46, 14, 4, 11, '#f4c58e')
  for (const x of [-46, -10]) {
    m.palace(x, 2.5, 1, 11.3, 13, 5, 3, '#ffe4be')
    m.rail(x, 26.76, 7.4, 11)
    for (const y of [7.75, 12.6, 17.45]) balcony(m, x, y, 7.6, 9)
  }
  m.arcade(-28, 2.53, 9.2, 7, 3.62, 5.35)
  m.box(cream, -28, 7.85, 8.3, 26, 0.3, 3)
  m.rail(-28, 8, 9.65, 25)
  for (let j = 0; j < 4; j++) {
    const x = 10 + j * 12.25
    m.palace(x, 2.53, -1, 12, 12, [3, 4, 3, 3][j], 3, plaster[j])
    balcony(m, x, 7.73, 5, 9)
    if (j % 2) balcony(m, x, 12.58, 5, 4)
  }
  for (const x of [-53, 2.9, 28, 52]) m.tree(x, 2.5, 10, 9.5)
}

export function varenna(m: Mason) {
  m.terrace(0, 2.48, -7, 102, 39)
  hill(m, true)
  campanile(m, 34, 21, -46, 6.8, 23, '#475652')
  const xs = [-46, -36, -25, -14, -5, 7, 18, 29, 39, 48]
  xs.forEach((x, i) => {
    const depth = 10 + Math.sin(i * 2.73) * 3,
      front = depth / 2 - 1
    m.palace(
      x,
      2.56,
      -1,
      i === 4 || i === 9 || i === 3 ? 8.3 : 9.64,
      depth,
      [2, 3, 4, 3, 2, 3, 3, 4, 2, 3][i],
      2,
      plaster[(i + 2) % 8],
      i % 3 ? '#214740' : '#5b392b',
    )
    if (i % 3 !== 1) balcony(m, x, 7.67, front, 6)
    if (i % 3 === 0) m.flowers(x, 7.75, front + 0.81, 4, '#d62632')
  })
  // Passeggiata degli Innamorati, a cantilevered walk with scarlet handrails.
  for (let i = 0; i <= 32; i++) {
    const x = -53 + i * 3
    const z = 15 + Math.cos(i * 0.23) * 1.45
    m.box('#cfaf88', x, 2.22, z - 1.74, 3.08, 0.53, 6.3)
    m.cylinder(shale, x, 0.9, z + 0.5, 0.47, 3)
    for (const b of [0, 1, 2]) m.box('#af3428', x + b - 1, 3.01, z + 1.17, 0.08, 1.12, 0.1)
    for (const h of [2.79, 3.6])
      m.box('#d4452c', x, h, z + 1.17, 3.12, 0.12, 0.12, Math.sin(i * 0.23) * 0.111)
    if (i < 12) {
      m.box('#913821', x, 4, z + 1.1, 0.18, 3.5, 0.18)
      m.box('#963b27', x, 5.7, z - 1, 0.2, 0.2, 4.4)
      m.round('#46703c', x, 5.83, z - 0.84, 5, 1.3, 4.8)
    }
  }
  for (const x of [-46, -19, 12, 47]) m.tree(x, 2.54, 9.2, 7.5)
}

export function vezio(m: Mason) {
  function fort(x: number, z: number, w: number, d: number, y: number) {
    m.box('#938373', x, y / 2, z, w, y, d)
    m.box(shale, x, y - 0.8, z, w + 0.65, 1, d + 0.65)
    for (let j = 0; j < w / 2.6; j++)
      for (const b of [-1, 1])
        m.box('#aa9578', x - w / 2 + 1.2 + j * 2.6, y + 0.85, z + b * (d / 2 - 0.5), 1.39, 1.8, 1.22)
    for (let j = 1; j < d / 2.6; j++)
      for (const b of [-1, 1])
        m.box('#aa9578', x + b * (w / 2 - 0.5), y + 0.85, z - d / 2 + 1.2 + j * 2.6, 1.22, 1.8, 1.39)
  }
  fort(0, 0, 17, 16, 75)
  fort(-2, 12, 51, 4, 51)
  fort(-25, 11, 9, 10, 56)
  fort(23, 11, 9, 10, 58)
  for (const u of [-4, 4]) for (const v of [60, 68]) m.box(dark, u, v, 8, 0.88, 3.5, 0.25)
  m.box(dark, 0, 80, 0, 0.26, 12, 0.26)
  for (let i = 0; i < 3; i++) m.box(['#128142', trim, '#ce3927'][i], 1 + 2 * i, 84, 0, 2, 3.4, 0.12)
}
