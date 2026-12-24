import { bridge, obstacles } from './sights.ts'
export { bridge }
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// World units are metres. North is -Z. Each promontory shares its footprint
// with the navigation constraints and the terraces built along its shore.
export const shores = [
  { x: -166, z: -147, rx: 132, rz: 112, h: 34 },
  { x: 309, z: -244, rx: 190, rz: 151, h: 48 },
  { x: -617, z: -240, rx: 403, rz: 370, h: 182 },
  { x: 940, z: -265, rx: 514, rz: 556, h: 240 },
  { x: -580, z: 597, rx: 394, rz: 373, h: 190 },
  { x: 264, z: 914, rx: 563, rz: 510, h: 213 },
  { x: 880, z: 500, rx: 306, rz: 302, h: 86 },
  { x: -890, z: -1288, rx: 641, rz: 616, h: 287 },
  { x: 800, z: -1600, rx: 600, rz: 475, h: 203 },
  { x: -259, z: 105, rx: 49, rz: 36, h: 9 },
  { x: -248, z: 342, rx: 68, rz: 95, h: 19 },
  { x: -173, z: -987, rx: 215, rz: 103, h: 35 },
  { x: 168, z: -831, rx: 95, rz: 122, h: 51 },
  { x: 513, z: -685, rx: 228, rz: 257, h: 154 },
  { x: -205, z: -1816, rx: 175, rz: 229, h: 107 },
]
export type Shore = (typeof shores)[number]

export const boundary = { x: 0, z: -320, rx: 1780, rz: 2050 }
export const lanes = [
  { x: 104, z: -503, rx: 74, rz: 84, rate: 0.041 },
  { x: 213, z: 197, rx: 76, rz: 104, rate: 0.035 },
]

export const moorings = [
  { x: 48, z: -133, yaw: -0.51, size: 1.15 },
  { x: -46, z: -347, yaw: 0.55, size: 0.97 },
  { x: -84, z: -702, yaw: -0.65, size: 1.06 },
  { x: 111, z: 284, yaw: 0.65, size: 1 },
  { x: -98, z: 145, yaw: 1.12, size: 1 },
  { x: -37, z: -841, yaw: 0.99, size: 0.83 },
  { x: 45, z: -743, yaw: -0.38, size: 0.87 },
  { x: 92, z: -1210, yaw: 1.24, size: 1.1 },
]

export const departure = { x: 0, z: -895, heading: Math.PI }
// Permanent channel marks, not attached to a course or the player's boat.
export const marks = [
  [11, -852],
  [-12, -852],
  [-19, -691],
  [18, -559],
  [-16, -408],
  [22, -298],
  [-19, -77],
  [29, -29],
  [-145, 49],
  [-318, 79],
  [-329, 207],
  [-186, 175],
  [-77, 285],
  [516, 288],
  [505, 249],
  [-131, -520],
  [58, -1557],
]
// Min/max X and Z of solid pier sections. Shared by chart and collision checks.
export const pierSections = [
  [-89, 19, -967, -909],
  [4, 7.2, -909, -877],
  [-26, -16, -909, -856],
  [-55, -26, -914, -868],
] as const

export function navigable(x: number, z: number) {
  if ((x / boundary.rx) ** 2 + ((z - boundary.z) / boundary.rz) ** 2 > 1) return false
  if (z < -852 && z > -971) {
    for (const [l, r, b, f] of pierSections)
      if (x > l - 3.35 && x < r + 3.35 && z > b - 3.35 && z < f + 3.35) return false
  }
  if (Math.abs(x - bridge.x) < bridge.halfDepth + 3.4) {
    const offset = Math.abs(z - bridge.z)
    const pier = (Math.floor(offset / bridge.span) + 0.5) * bridge.span
    if (pier <= bridge.arches * bridge.span * 0.5 && Math.abs(offset - pier) < bridge.pier * 0.5 + 3.4)
      return false
  }
  for (const hit of obstacles) if (hit(x, z)) return false
  for (let i = 0; i < marks.length; i++) {
    const point = marks[i]
    if ((x - point[0]) ** 2 + (z - point[1]) ** 2 < 3.85 ** 2) return false
  }
  for (const m of moorings) {
    if ((x - m.x) ** 2 + (z - m.z) ** 2 < (3.8 + 5.5 * m.size) ** 2) return false
  }
  for (const s of shores) {
    if (((x - s.x) / (s.rx + 5)) ** 2 + ((z - s.z) / (s.rz + 5)) ** 2 < 1) return false
  }
  return true
}

export function surface(s: Shore, angle: number, r: number) {
  const x = s.x + Math.cos(angle) * r * s.rx
  const z = s.z + Math.sin(angle) * r * s.rz
  const n =
    Math.sin(x * 0.076 + Math.sin(z * 0.095)) * Math.cos(z * 0.064) * 0.1 +
    Math.sin(x * 0.021 + z * 0.023) * 0.19 +
    Math.sin(angle * 5) * 0.085
  const y = 1.25 + s.h * Math.pow(1 - r * r, 2.2) * (1 + n * (0.4 + r))
  return { x, z, y }
}
