import { navigable } from './world.ts'
import { sights, distance, direction, type Point, type Sight } from './sights.ts'

// The chart is for steering by hand. Check segments against the actual static
// obstacles; underway ferries still have right of way.
export function clearLine(a: Point, b: Point) {
  const steps = Math.ceil(distance(a, b) / 2)
  for (let i = 1; i <= steps; i++) {
    if (!navigable(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false
  }
  return true
}
type Node = Point & { previous?: Node; cost: number; estimate: number }
const step = 16
const key = (p: Point) => Math.round(p.z) * 8192 + Math.round(p.x)
const steps = [
  [-1, 0],
  [1, 0],
  [0, 1],
  [0, -1],
  [-1, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
]

// A* runs on destination selection or when a player strays off course,
// never in the render loop. Straighten the resulting coastal route.
export function course(from: Point, to: Point): Point[] {
  const start: Node = { x: from.x, z: from.z, cost: 0, estimate: distance(from, to) }
  if (clearLine(from, to)) return [to]
  const open = [start],
    costs = new Map([[key(start), 0]])
  while (open.length && costs.size < 65000) {
    let best = 0
    for (let i = 1; i < open.length; i++) if (open[i].estimate < open[best].estimate) best = i
    const here = open[best]
    open[best] = open[open.length - 1]
    open.pop()
    if (here.cost > costs.get(key(here))!) continue
    if (distance(here, to) < step * 2 && clearLine(here, to)) {
      const path = [to]
      let p = here
      while (p.previous) {
        if (!clearLine(p.previous, path[0])) path.unshift({ x: p.x, z: p.z })
        p = p.previous
      }
      return path
    }
    for (const [dx, dz] of steps) {
      const x = here.x + dx * step,
        z = here.z + dz * step,
        cost = here.cost + (dx * dz ? step * Math.SQRT2 : step)
      const next = { x, z, cost, previous: here, estimate: cost + Math.hypot(to.x - x, to.z - z) }
      const id = key(next)
      if ((costs.get(id) ?? Infinity) <= cost || !navigable(x, z) || !clearLine(here, next)) continue
      costs.set(id, cost)
      open.push(next)
    }
  }
  return []
}
export function length(from: Point, path: Point[]) {
  return path.reduce((total, point, i) => total + distance(i ? path[i - 1] : from, point), 0)
}
export function vicinity(boat: Point & { heading: number }, goal?: Sight) {
  const score = (p: Sight) => {
    const d = distance(boat, p),
      v = distance(boat, p.view)
    const facing = Math.cos(direction(boat, p) - boat.heading)
    return Math.min(d, v + 47) + (1 - facing) * 36 - (goal === p ? 35 : 0)
  }
  let near = sights[0]
  for (const site of sights) if (score(site) < score(near)) near = site
  const range = distance(boat, near)
  // The castle viewpoint lies beside the Bellagio fairway. Sailing past it
  // with the castle abeam should not interrupt a different tour.
  const atView = distance(boat, near.view) < 32 && Math.cos(direction(boat, near) - boat.heading) > 0.45
  const guided = goal === near && range < (near.id === 'vezio' ? 290 : 134)
  return { site: near, range, close: range < 103 || atView || guided }
}
