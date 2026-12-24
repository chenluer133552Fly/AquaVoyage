import { distance, direction, sights, type Point } from './sights.ts'
import { clearLine } from './navigation.ts'
import { departure } from './world.ts'

// Gates follow the navigable channel, independently of the points used for
// jumping to a postcard view. The same gates drive the HUD, chart and helm.
function gate(x: number, z: number, name: string, speed: number, look?: string) {
  return { x, z, name, speed, look: sights.find((site) => site.id === look) }
}
export const tour = [
  gate(departure.x, departure.z, '北湾码头', 6),
  gate(0, -805, '驶出北湾', 10),
  gate(0, -533, '湖心航道', 21),
  gate(0, -330, '贝拉焦方向', 20),
  gate(3, -232, '贝拉焦湖滨', 13, 'bellagio'),
  gate(9, -150, '沿酒店岸线', 7, 'bellagio'),
  gate(7, -76, '经过客船码头', 9, 'bellagio'),
  gate(-26, -9, '右转进入西湾', 11),
  gate(-97, 29, '向西驶过岬角', 13),
  gate(-194, 22, '科马奇纳岛', 13, 'comacina'),
  gate(-292, 14, '环岛北岸', 11, 'comacina'),
  gate(-354, 65, '西侧水道', 10),
  gate(-351, 146, '绕过岛尾', 9),
  gate(-297, 195, '驶向别墅花园', 10, 'balbianello'),
  gate(-232, 195, '巴尔比亚内洛别墅', 7, 'balbianello'),
  gate(-169, 207, '绕过半岛', 7, 'balbianello'),
  gate(-132, 257, '半岛东岸', 9, 'balbianello'),
  gate(-67, 333, '南部湖区', 15),
  gate(-46, 386, '南湾转向', 9),
  gate(-54, 432, '内索峡谷入口', 8, 'nesso'),
  gate(-95, 461, '内索峡谷', 10, 'nesso'),
]
export type Helm = Point & {
  heading: number
  leg: number
  pilot: boolean
  speed: number
  contact: number
}
export const relativeAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export function togglePilot(v: Helm) {
  if (v.pilot) {
    v.pilot = false
    return
  }
  let closest = Infinity
  let next = 0
  for (let i = 1; i < tour.length; i++) {
    const a = tour[i - 1],
      b = tour[i]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const fraction = Math.max(
      0,
      Math.min(1, ((v.x - a.x) * dx + (v.z - a.z) * dz) / (dx * dx + dz * dz)),
    )
    const d = Math.hypot(v.x - a.x - fraction * dx, v.z - a.z - fraction * dz)
    if (d < 58 && d < closest && clearLine(v, b)) {
      closest = d
      next = i
    }
  }
  if (next && closest < 58) {
    v.leg = next
    v.pilot = true
  }
}
export function progress(v: Helm) {
  if (v.leg === tour.length && !v.pilot && distance(v, tour[tour.length - 1]) > 45) v.leg = 0
  if (v.leg < 1 || v.leg >= tour.length) return
  const target = tour[v.leg]
  const last = v.leg === tour.length - 1
  const gap = distance(v, target)
  if (gap < (last ? 6 : Math.max(14, Math.abs(v.speed) * 1.4))) {
    v.leg++
    return
  }
  // A manual skipper can take the inside of a bend, or pass a gate at a distance.
  if (!v.pilot && gap > 35) {
    for (let i = v.leg + 1; i < tour.length; i++) {
      if (distance(tour[i], v) < 30) {
        v.leg = i + 1
        return
      }
    }
  }
}

// Assisted mode requests speed and rudder only. It uses exactly the same
// inertia, collisions, distance counter and fixed physics steps as manual driving.
export function helmError(v: Helm) {
  const next = v.leg === tour.length ? tour.at(-1)?.look : tour[v.leg]
  return next ? relativeAngle(direction(v, next) - v.heading) : 0
}
export function pilotSpeed(v: Helm, error: number) {
  const next = tour[v.leg]
  if (!next || Math.abs(error) > 1.22) return 0
  const gap = distance(v, next)
  const speed = tour[v.leg + 1] ? next.speed : Math.min(next.speed, gap * 0.46)
  return speed * Math.max(0.25, Math.cos(error) ** 2)
}

export function scenicLook(v: Helm) {
  if (!v.pilot) return 0
  const focus = tour[Math.min(tour.length - 1, v.leg)]?.look
  if (!focus) return 0
  const delta = relativeAngle(direction(v, focus) - v.heading)
  const weight = Math.max(0, Math.min(1, (185 - distance(v, focus)) / 95))
  return Math.max(-1.53, Math.min(1.53, delta)) * weight
}
