import { reserved } from '../game/sights'
import { random, shores, groundPoint } from '../game/world'
import type { Plot } from './Architecture'

// Each hamlet has its own centre on the shoreline, growth direction, palette
// and depth. The headlands around Balbianello and Comacina stay wooded.
const districts: [number, number, number, number, number[]][] = [
  [0, -1.32, 7, 2, [0, 2, 4, 3]],
  [0, 0.98, 6, 2, [2, 4, 3]],
  [1, 3.92, 10, 3, [1, 2, 0]],
  [1, 2.04, 5, 2, [0, 2, 1, 4]],
  [2, -0.27, 7, 2, [3, 5, 2]],
  [2, 0.83, 12, 3, [0, 1, 2, 4]],
  [2, -1.34, 5, 1, [3, 4, 5]],
  [3, 3.55, 9, 3, [2, 4, 0]],
  [3, 2.74, 6, 2, [4, 5]],
  [4, -0.65, 9, 2, [4, 5, 2]],
  [4, -1.74, 7, 2, [3, 2, 4]],
  [5, -1.54, 9, 2, [0, 1, 2]],
  [5, -2.16, 6, 1, [1, 0, 2]],
  [6, 3.02, 13, 3, [3, 5, 4]],
  [6, 4.13, 7, 2, [2, 4, 5]],
  [7, 0.65, 8, 2, [3, 4, 5]],
  [7, -0.22, 9, 2, [4, 3, 2]],
  [8, 2.48, 12, 3, [0, 4, 2]],
  [8, 3.32, 6, 1, [3, 5]],
  [11, 0.94, 5, 2, [0, 2, 1]],
  [12, 2.74, 4, 1, [3, 4, 2]],
  [13, 2.17, 8, 2, [2, 0, 4]],
  [14, 1.23, 6, 2, [1, 4, 5]],
]
const plots: Plot[] = []
export const promenades = new Set<Plot>()
const rand = random(3381)
const shades = ['#f0ddc6', '#ffecde', '#ffcfb1', '#ebedff', '#fffbef', '#f3e5e1']
for (const [i, angle, n, rows, options] of districts) {
  const s = shores[i]
  const frontage = Math.hypot(s.rx * Math.sin(angle), s.rz * Math.cos(angle))
  for (let level = 0; level < rows; level++) {
    for (let j = 0; j < n - level * 2; j++) {
      const a = angle + ((j - (n - 1) * 0.5 + level * 1.3) * 15.7 + rand() * 2) / frontage
      const r =
        1 - (10.6 + level * 16 + rand() * 3.2) / Math.hypot(s.rx * Math.cos(a), s.rz * Math.sin(a))
      const { x, y, z } = groundPoint(s, a, r)
      const style = options[Math.floor(rand() * options.length)]
      const w = (style >= 3 ? 14 : 9.8) + rand() * 3
      if (reserved(x, z, w * 0.55) || plots.some((p) => Math.hypot(p.x - x, p.z - z) < (p.w + w) * 0.45))
        continue
      if (
        shores.some(
          (other) =>
            other !== s && ((x - other.x) / other.rx) ** 2 + ((z - other.z) / other.rz) ** 2 < 1,
        )
      )
        continue
      plots.push({
        x,
        y: Math.max(level === 0 ? 1.85 : 1.12, y - 0.28),
        z,
        w,
        h: 8.5 + rand() * 6.5,
        d: 8.5 + rand() * 3.8,
        style,
        yaw: Math.atan2(Math.cos(a) * s.rz, Math.sin(a) * s.rx) + (rand() - 0.5) * 0.23,
        tint: shades[Math.floor(rand() * shades.length)],
      })
      if (level === 0) promenades.add(plots[plots.length - 1])
    }
  }
}
export const hamlets = plots
