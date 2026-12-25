import { Mason, cream, trim, shale, rust, dark } from './stonework'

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
  for (const b of [-1, 1]) {
    const f = z + b * (w * 0.5 + 0.1)
    for (let j = 0; j < 2; j++) m.box('#6c5844', x, y + h - 12.4 - j * 4.3, f, 0.18 * w, 2.23, 0.23)
    for (const s of [-1, 1])
      m.box('#c28c55', x + s * w * 0.33, y + (h - 5.4) / 2, f, 0.16, h - 5.4, 0.14)
    m.box(cream, x, y + h - 10.8, z, w + 0.31, 0.21, w + 0.32)
    if (w < 6) continue
    const cy = y + h - 8
    m.round('#765632', x, cy, f, 0.72 * w, 0.72 * w, 0.28)
    m.round(trim, x, cy, f + 0.13 * b, 0.64 * w, 0.64 * w, 0.24)
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6
      m.box(
        dark,
        x + Math.sin(angle) * w * 0.264,
        cy + Math.cos(angle) * w * 0.264,
        f + 0.26 * b,
        0.096,
        0.32,
        0.086,
        0,
        0,
        -angle,
      )
    }
    m.beam(dark, [x - 1.06, cy + 0.66, f + b * 0.32], [x, cy, f + b * 0.32], 0.14)
    m.beam(dark, [x, cy, f + b * 0.32], [x + 1.34, cy + 0.94, f + b * 0.32], 0.11)
  }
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

// Bellagio rises gently behind the ferry landing. Keep a narrow uphill
// passage between the grand hotel and the small waterfront shops.
export function bellagio(m: Mason) {
  m.terrace(0, 2.48, -6, 110, 42)
  const ivory = '#ffeed8'
  m.house(3, -28, 2.5, -1.5, 28, 20, 14)
  for (const x of [-43.8, -12.2]) {
    m.house(5, x, 2.5, 0.3, 14, 23.5, 14.4, 0, ivory)
    m.rail(x, 26.14, 7.98, 13.8)
    balcony(m, x, 10.5, 7.6, 11.5)
    m.flowers(x, 10.55, 8.2, 9.8, '#c61f53')
    for (const u of [-5.7, 5.7]) {
      m.box(trim, x + u, 14.3, 7.55, 0.41, 23.7, 0.46)
      m.cylinder(cream, x + u, 26.54, 7.73, 0.53, 0.92)
      m.round(cream, x + u, 27.23, 7.73, 0.68, 0.93)
    }
  }
  m.arcade(-28, 2.53, 9.2, 7, 3.62, 5.35)
  m.box(cream, -28, 7.85, 8.3, 26, 0.3, 3)
  m.rail(-28, 8, 9.65, 25)
  for (let j = 0; j < 4; j++) {
    const x = 10 + j * 12.25
    m.house(
      [2, 0, 4, 2][j],
      x,
      2.53,
      -1,
      11.85,
      [13.8, 18, 16.3, 12][j],
      12,
      0.028 * j,
      j === 3 ? '#ffddcc' : '#ffffff',
    )
    if (j === 1) balcony(m, x, 7.1, 5, 10)
  }
  for (let level = 0; level < 4; level++) {
    const z = -16 - level * 14
    for (let j = -4; j < 4; j++) {
      if ((level === 2 && j === -2) || (level > 1 && j === 3)) continue
      const x = (j + 0.5) * 12 + Math.sign(j + 0.5) * (3 + level * 0.45)
      const y = 7.5 + level * 6.2 + m.rand() * 2
      m.terrace(x, y, z, 12.1, 14)
      m.house(
        [0, 2, 4, 5, 1, 2, 0, 3][(j + 4 + level * 3) % 8],
        x,
        y,
        z,
        10 + m.rand() * 1.55,
        10 + m.rand() * 7,
        11,
        (m.rand() - 0.5) * 0.21,
      )
      if (j % 2 === 0) m.tree(x + 5.4, y, z + 5.3, 10, true)
    }
  }
  m.stairs(0, 2.52, 7, 5.5, 119, 0.218, 0.53)
  campanile(m, -21, 20, -45, 7.4, 29, '#693b2b')
  for (const x of [-52, 2.9, 28, 52]) m.tree(x, 2.5, 10, 10.9)
  for (const x of [-41, -34, -23, -17]) m.tree(x, 2.6, 12.65, 7.4, false, true)
}

// The fishermen's quarter follows a concave harbour. Each frontage has its
// own tangent. The high quay gives way to a slipway and a covered red walk.
export const portEdge = (x: number) => 5 + 0.00465 * x * x + 0.96 * Math.sin(x * 0.11)
export const portYaw = (x: number) => -Math.atan(0.0093 * x + 0.1056 * Math.cos(x * 0.11))
export function varenna(m: Mason) {
  const paint = ['#fff9eb', '#e7f4ff', '#ffbeab', '#ffefff', '#fff5d4']
  const styles = [1, 0, 2, 4, 1, 5, 2, 0, 1, 4, 2]
  const heights = [11, 16, 10, 14, 11.5, 9, 11, 15, 18, 14, 11]
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * 9.3,
      y = 2.3 + 0.004 * x * x * 0.31 + (j === 4 ? 0.74 : 0)
    const z = portEdge(x) - 9.5,
      yaw = portYaw(x)
    m.terrace(x, y, z - 1, 9.54, 10.9)
    m.house(styles[j], x, y, z, 8.74, heights[j], 8.7, yaw, paint[j % 5])
    if (j === 1 || j === 7) m.flowers(x, y + 4.96, z + 4.73, 4.4, '#b81639')
  }
  for (let j = -18; j <= 18; j++) {
    const x = j * 2.86,
      z = portEdge(x),
      yaw = portYaw(x)
    const y = 2.23 + 0.00124 * x * x
    m.box(shale, x, (y - 4) / 2, z - 3.8, 3.1, y + 4, 7.6)
    m.box('#e3c6a7', x, y - 0.14, z - 2.22, 3.35, 0.32, 4.64, yaw)
    if (j < -5) {
      m.box('#a58e74', x, y - 0.22, z + 0.87, 3.38, 0.34, 2.5, yaw)
      m.cylinder(shale, x, y / 2 - 0.4, z + 1.47, 0.36, y + 1)
      for (const b of [0, 1, 2])
        m.box('#be371b', x + b - 1, y + 0.6, z + 2 - (b - 1) * Math.tan(yaw), 0.08, 1.19, 0.08)
      for (const v of [0.39, 1.12]) m.box('#ca4324', x, y + v, z + 2, 3.24, 0.105, 0.1, yaw)
      if (j < -9) {
        m.box('#924325', x, y + 1.7, z + 1.92, 0.13, 3.45, 0.13)
        m.box('#743f24', x, y + 3.33, z + 0.25, 0.2, 0.17, 3.42)
        for (let k = 0; k < 3; k++) m.rock('#456427', x + k - 1, y + 3.35, z + 0.41, 2.5, 1.12, 4.51)
      }
    }
    if (j > 12 || j < -9) m.rock('#686353', x, y * 0.3, z + 0.5, 5, y + 1, 5)
  }
  m.stairs(0, 0.2, 10.1, 7, 10, 0.207, 0.55)
  for (const x of [-45, -30, -20, 11, 38]) {
    m.tree(x, 10 + Math.sin(x * 0.4) * 3, -10, 10 + m.rand() * 6, false, true)
  }
  for (let j = 0; j < 12; j++) m.tree(-48 + j * 7.1, 22, -29 - m.rand() * 14, 14 + m.rand() * 8, true)
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < 10 - row; j++) {
      if ((j === 6 && row >= 1) || (j === 7 && row === 2)) continue
      const x = (j - (9 - row) / 2) * 10.8 + row * 1.2
      const y = 6.6 + row * 7.4 + Math.sin(j * 0.95) * 2.2 + m.rand() * 2.8 + Math.max(0, x) * 0.13
      const z = -17 - row * 12 + 0.003 * x * x
      m.terrace(x, y, z, 10.81, 12.4)
      m.house(
        (3 * j + row + Math.floor(m.rand() * 4)) % 6,
        x,
        y,
        z,
        9 + m.rand(),
        9 + m.rand() * 6,
        9,
        portYaw(x) * 0.42,
        paint[(row + j) % 5],
      )
      if (j % 3 === 0) m.tree(x - 4.7, y, z + 5.4, 12 + m.rand() * 4, true)
    }
  }
  m.terrace(24, 29, -43, 15, 14)
  // Forest and talus at the flanks of the steep village, visible from Vezio.
  for (const side of [-1, 1])
    for (let j = 0; j < 27; j++) {
      const z = 4 - 2.5 * j
      const x = side * (53 - Math.max(0, j - 7) * 0.69)
      const height = 6 + j * 1.22
      m.rock('#686353', x, height * 0.35, z, 11, height * 1.38, 13)
      m.tree(x + side * (2 + m.rand() * 4), height * 0.52, z, 9 + m.rand() * 11, j % 4 === 0)
      m.tree(x + side * (6 + m.rand() * 6), height * 0.24, z, 7 + m.rand() * 8)
    }
  campanile(m, 24, 28, -42, 6.5, 28, '#435563')
  for (const x of [-50, -26, 14, 46]) m.tree(x, 2 + 0.00124 * x * x, portEdge(x) - 3.1, 8.5, true)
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
  for (const b of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = b * (7 + j * 4.2)
      m.box('#938373', x, 37 - j * 0.85, 14.5 + j * 0.59, 4.4, 20 - j, 2.21, b * 0.1)
      m.rock('#686353', x, 23 - j * 0.95, 18, 16, 31 - j * 0.82, 12)
      m.tree(x, 31 - j * 1.55, 19.7, 11 + m.rand() * 10, j % 3 === 0)
      for (const r of [-1, 1])
        m.box(shale, x + r, 47.74 - j * 1.35, 14.5 + j * 0.59, 1.27, 1.5, 2.24, b * 0.1)
    }
    for (const h of [54, 62, 70]) m.box(dark, 8.5 * b, h, 1, 0.26, 3.9, 0.83)
  }
  m.arch(0, 41, 15, 3, 2.2, shale)
  m.box('#33291d', 0, 41, 14.16, 6.5, 9, 0.35)
  for (const x of [-1.95, 0, 1.95]) m.box('#705236', x, 40.5, 14.48, 0.2, 6, 0.11)
  for (const u of [-4, 4]) for (const v of [60, 68]) m.box(dark, u, v, 8, 0.88, 3.5, 0.25)
  m.box(dark, 0, 80, 0, 0.26, 12, 0.26)
  for (let i = 0; i < 3; i++) m.box(['#128142', trim, '#ce3927'][i], 1 + 2 * i, 84, 0, 2, 3.4, 0.12)
}
