import { navigable, lanes } from './world.ts'

export const driveKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space']
export const freshVoyage = () => ({
  x: 0,
  z: 0,
  heading: 0,
  speed: 0,
  turn: 0,
  engine: 0,
  elapsed: 0,
  distance: 0,
  remainder: 0,
  contact: 0,
  ferries: lanes.map(() => Math.PI),
})
export type Voyage = ReturnType<typeof freshVoyage>
export const boat = freshVoyage()
export const keys = new Set<string>()
export const cruiseSpeed = 9,
  topSpeed = 120 / 3.6

function step(v: Voyage, pressed: Set<string>, dt: number) {
  const throttle = Number(pressed.has('KeyW')) - Number(pressed.has('KeyS'))
  const steering = Number(pressed.has('KeyA')) - Number(pressed.has('KeyD'))
  const brake = pressed.has('Space')
  const boost = pressed.has('ShiftLeft') || pressed.has('ShiftRight')
  const target = brake
    ? 0
    : throttle * (throttle > 0 ? (boost ? topSpeed : cruiseSpeed) : boost ? 5.6 : 3.8)
  const power = brake
    ? 2.05
    : throttle === 0
      ? 0.32
      : target * v.speed < 0
        ? 0.94
        : boost && throttle > 0
          ? 0.68
          : 0.48
  v.speed += (target - v.speed) * (1 - Math.exp(-power * dt))
  if (!target && Math.abs(v.speed) < 0.025) v.speed = 0
  if (target === topSpeed && topSpeed - v.speed < 0.08) v.speed = topSpeed
  v.engine += ((brake ? 0 : throttle) - v.engine) * (1 - Math.exp(-3.3 * dt))
  const turnRate = steering * (0.17 + 0.46 * (1 - Math.exp(-Math.abs(v.speed) * 0.16)))
  v.turn += (turnRate - v.turn) * (1 - Math.exp(-3.5 * dt))
  v.heading += v.turn * dt
  const dx = -Math.sin(v.heading) * v.speed * dt,
    dz = -Math.cos(v.heading) * v.speed * dt
  const x = v.x + dx,
    z = v.z + dz
  v.contact = Math.max(0, v.contact - dt)
  let blocked = false
  for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i],
      a = v.ferries[i]
    const dx = x - lane.x - lane.rx * Math.cos(a),
      dz = z - lane.z - lane.rz * Math.sin(a)
    const gap = dx * dx + dz * dz
    if (gap > 22 * 22) v.ferries[i] += lane.rate * dt
    if (gap < 15 * 15) blocked = true
  }
  if (blocked || !navigable(x, z)) {
    v.contact = 0.7
    v.speed = 0
  } else {
    v.x = x
    v.z = z
    v.distance += Math.hypot(dx, dz)
  }
  v.elapsed += dt
}

// Fixed integration steps make handling independent of the render refresh rate.
export function advance(v: Voyage, pressed: Set<string>, dt: number) {
  const tick = 1 / 120
  v.remainder += Math.min(dt, 2)
  while (v.remainder >= tick - 1e-10) {
    step(v, pressed, tick)
    v.remainder -= tick
  }
}
